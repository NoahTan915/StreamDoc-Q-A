"""FastAPI application – RAG over PDF documents with OpenAI."""

from __future__ import annotations

import json
import logging

from openai import OpenAI, OpenAIError
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.config import settings
from app.pdf_utils import chunk_text, extract_text_from_pdf
from app.vector_store import index_chunks, list_sources, search

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------
app = FastAPI(
    title="RAG Docs API",
    description="Upload PDFs, index them into ChromaDB, and chat with your documents via OpenAI.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, description="User's question")
    top_k: int = Field(default=5, ge=1, le=20, description="Number of context chunks to retrieve")
    sources: list[str] | None = Field(default=None, description="Filter to these document filenames")


class UploadResponse(BaseModel):
    filename: str
    chunks_indexed: int
    message: str


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

SYSTEM_PROMPT = """\
You are a helpful assistant that answers questions based on the provided document context.
Use ONLY the context below to answer. If the context does not contain enough information,
say so clearly — do not make up facts.

When referencing information, mention the source document name if available.
Answer in the same language as the user's question.
"""


@app.post("/upload", response_model=UploadResponse)
async def upload_pdf(file: UploadFile = File(...)):
    """Accept a PDF file, extract text, chunk it, and index into ChromaDB."""

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are accepted. Please upload a .pdf file.",
        )

    if file.content_type and file.content_type != "application/pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are accepted. Please upload a .pdf file.",
        )

    try:
        pdf_bytes = await file.read()
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to read uploaded file: {exc}")

    if len(pdf_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        text = extract_text_from_pdf(pdf_bytes)
    except Exception as exc:
        logger.error("PDF extraction failed: %s", exc)
        raise HTTPException(status_code=422, detail=f"Could not extract text from PDF: {exc}")

    if not text.strip():
        raise HTTPException(
            status_code=422,
            detail="No text could be extracted from this PDF. It may be a scanned/image-only document.",
        )

    chunks = chunk_text(text)
    num_indexed = index_chunks(chunks, filename=file.filename or "unknown.pdf")

    logger.info("Indexed %d chunks from '%s'", num_indexed, file.filename)

    return UploadResponse(
        filename=file.filename or "unknown.pdf",
        chunks_indexed=num_indexed,
        message=f"Successfully indexed {num_indexed} chunks from '{file.filename}'.",
    )


@app.get("/documents")
async def get_documents():
    """List all unique document filenames that have been indexed."""
    return {"documents": list_sources()}


@app.post("/search")
async def search_context(request: ChatRequest):
    """Retrieve relevant context chunks from ChromaDB without calling OpenAI."""

    hits = search(request.message, top_k=request.top_k, sources=request.sources)

    return {
        "context": [
            {
                "document": h["document"],
                "source": h["source"],
                "score": h["score"],
            }
            for h in hits
        ],
        "sources": list({h["source"] for h in hits}),
    }


@app.post("/chat")
async def chat(request: ChatRequest):
    """Retrieve relevant context from ChromaDB and return a streamed response from OpenAI."""

    if not settings.OPENAI_API_KEY:
        raise HTTPException(
            status_code=500,
            detail="OPENAI_API_KEY is not configured. Set it in .env.",
        )

    # get context from chromadb
    hits = search(request.message, top_k=request.top_k, sources=request.sources)

    if not hits:
        context_block = "(No documents have been indexed yet. Please upload a PDF first.)"
    else:
        context_parts: list[str] = []
        for i, hit in enumerate(hits, 1):
            context_parts.append(
                f"[Source: {hit['source']} | Relevance: {hit['score']:.2f}]\n{hit['document']}"
            )
        context_block = "\n\n---\n\n".join(context_parts)

    user_message = (
        f"## Document Context\n\n{context_block}\n\n"
        f"---\n\n"
        f"## User Question\n\n{request.message}"
    )

    client = OpenAI(api_key=settings.OPENAI_API_KEY)

    def event_stream():
        try:
            stream = client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_message},
                ],
                stream=True,
            )
            for chunk in stream:
                content = chunk.choices[0].delta.content
                if content is not None:
                    yield f"data: {json.dumps({'type': 'text', 'content': content})}\n\n"
            
            sources = list({h["source"] for h in hits}) if hits else []
            yield f"data: {json.dumps({'type': 'sources', 'sources': sources})}\n\n"
            
            yield f"data: {json.dumps({'type': 'done'})}\n\n"
            
        except OpenAIError as exc:
            logger.error("OpenAI API error: %s", exc)
            yield f"data: {json.dumps({'type': 'error', 'content': f'OpenAI API error: {exc}'})}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@app.get("/health")
async def health():
    """Basic health check endpoint."""
    from app.vector_store import get_collection

    collection = get_collection()
    return {
        "status": "healthy",
        "documents_indexed": collection.count(),
        "embedding_model": settings.EMBEDDING_MODEL,
        "openai_model": settings.OPENAI_MODEL,
    }
