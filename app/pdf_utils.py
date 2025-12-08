"""PDF text extraction and chunking utilities."""

from __future__ import annotations
import pymupdf
from app.config import settings


def extract_text_from_pdf(pdf_bytes: bytes) -> str:
    """Extract all text from a PDF file given its raw bytes."""
    doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
    pages: list[str] = []
    for page in doc:
        text = page.get_text()
        if text.strip():
            pages.append(text)
    doc.close()
    return "\n\n".join(pages)


def chunk_text(text: str) -> list[str]:
    """
    Split text into overlapping chunks for embedding.
    
    Args:
        text: Text to split
        chunk_size: Size of each chunk
        chunk_overlap: Overlap between chunks
        
    Returns:
        List of text chunks
    """
    if len(text) <= settings.CHUNK_SIZE:
        return [text]
    
    chunks = []
    start = 0
    
    while start < len(text):
        end = start + settings.CHUNK_SIZE
        chunk = text[start:end]
        
        if end < len(text):
            last_period = chunk.rfind('.')
            last_newline = chunk.rfind('\n')
            break_point = max(last_period, last_newline)
            
            if break_point > settings.CHUNK_SIZE * 0.5:
                chunk = chunk[:break_point + 1]
                end = start + break_point + 1
        
        chunks.append(chunk.strip())
        start = end - settings.CHUNK_OVERLAP
        
        if start >= len(text):
            break
    
    return chunks
