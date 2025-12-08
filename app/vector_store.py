"""ChromaDB vector store management with OpenAI embeddings."""

from __future__ import annotations

import hashlib
from pathlib import Path

import chromadb
from openai import OpenAI

from app.config import settings

_openai_client: OpenAI | None = None
_chroma_client: chromadb.ClientAPI | None = None


def _get_openai_client() -> OpenAI:
    """Return (and cache) the OpenAI client."""
    global _openai_client
    if _openai_client is None:
        _openai_client = OpenAI(api_key=settings.OPENAI_API_KEY)
    return _openai_client


def _embed(texts: list[str]) -> list[list[float]]:
    """Get embeddings for a list of texts via OpenAI API."""
    client = _get_openai_client()
    response = client.embeddings.create(
        model=settings.EMBEDDING_MODEL,
        input=texts,
    )
    return [item.embedding for item in response.data]


def get_chroma_client() -> chromadb.ClientAPI:
    """Return (and cache) the persistent ChromaDB client."""
    global _chroma_client
    if _chroma_client is None:
        persist_dir = Path(settings.CHROMA_PERSIST_DIR)
        persist_dir.mkdir(parents=True, exist_ok=True)
        _chroma_client = chromadb.PersistentClient(path=str(persist_dir))
    return _chroma_client


def get_collection() -> chromadb.Collection:
    """Return the default document collection, creating it if needed."""
    client = get_chroma_client()
    return client.get_or_create_collection(
        name=settings.COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )


def index_chunks(
    chunks: list[str],
    filename: str,
) -> int:
    """Embed and store text chunks in ChromaDB.

    Returns the number of chunks indexed.
    """
    if not chunks:
        return 0

    collection = get_collection()
    embeddings = _embed(chunks)

    ids = [
        hashlib.sha256(f"{filename}::{i}::{c[:64]}".encode()).hexdigest()[:16]
        for i, c in enumerate(chunks)
    ]

    metadatas = [
        {"source": filename, "chunk_index": i}
        for i in range(len(chunks))
    ]

    collection.upsert(
        ids=ids,
        embeddings=embeddings,
        documents=chunks,
        metadatas=metadatas,
    )

    return len(chunks)


def list_sources() -> list[dict]:
    """Return a sorted list of unique source filenames and mock metadata."""
    collection = get_collection()
    if collection.count() == 0:
        return []

    all_meta = collection.get(include=["metadatas"])["metadatas"]
    source_names = sorted({m.get("source", "unknown") for m in all_meta if m})
    
    sources = []
    for name in source_names:
        sources.append({
            "id": name,
            "filename": name,
            "status": "Indexed",
        })
        
    return sources


def search(
    query: str,
    top_k: int | None = None,
    sources: list[str] | None = None,
) -> list[dict]:
    """Semantic search over indexed documents.

    Args:
        query: The search query.
        top_k: Max results to return.
        sources: If provided, restrict search to chunks from these filenames.

    Returns a list of dicts with keys: document, source, score.
    """
    if top_k is None:
        top_k = settings.TOP_K

    collection = get_collection()

    if collection.count() == 0:
        return []

    query_embedding = _embed([query])

    query_kwargs: dict = {
        "query_embeddings": query_embedding,
        "n_results": min(top_k, collection.count()),
        "include": ["documents", "metadatas", "distances"],
    }

    if sources:
        if len(sources) == 1:
            query_kwargs["where"] = {"source": sources[0]}
        else:
            query_kwargs["where"] = {"source": {"$in": sources}}

    results = collection.query(**query_kwargs)

    hits: list[dict] = []
    for doc, meta, dist in zip(
        results["documents"][0],
        results["metadatas"][0],
        results["distances"][0],
    ):
        hits.append(
            {
                "document": doc,
                "source": meta.get("source", "unknown"),
                "score": 1 - dist,
            }
        )

    return hits
