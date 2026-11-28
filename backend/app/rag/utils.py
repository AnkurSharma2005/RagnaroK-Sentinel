"""Utility helpers for the hybrid RAG module."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from hashlib import blake2b
from pathlib import Path
from typing import Dict, Any, List, Sequence, Optional
import math
import os
import re


class Document:
    """Simple document container."""

    def __init__(self, doc_id: str, text: str, metadata: Dict[str, Any] = None):
        self.id = str(doc_id)
        self.text = text
        self.metadata = metadata or {}

    def to_dict(self) -> Dict[str, Any]:
        return {"id": self.id, "text": self.text, "metadata": self.metadata}

    def __repr__(self) -> str:  # pragma: no cover - simple repr
        return f"Document(id={self.id!r}, text={self.text[:30]!r})"


_TOKEN_RE = re.compile(r"[a-z0-9]+")


def simple_tokenize(text: str) -> List[str]:
    """Lowercase alphanumeric tokens (punctuation stripped)."""
    return _TOKEN_RE.findall((text or "").lower())


def canonical_chunk_id(doc_id: str, page_number: int, chunk_index: int, chunk: str) -> str:
    """Shared chunk identity across all retriever strategies."""
    digest = blake2b(chunk.encode("utf-8"), digest_size=12).hexdigest()
    return f"{doc_id}:{page_number}:{chunk_index}:{digest}"


def document_key(doc: Dict[str, Any]) -> str:
    """Stable deduplication key for fusion across retriever outputs."""
    chunk_id = doc.get("chunk_id") or doc.get("_id") or doc.get("id")
    if chunk_id:
        return str(chunk_id)
    doc_id = doc.get("doc_id")
    if doc_id is not None:
        return f"{doc_id}:{doc.get('page_number', 0)}:{doc.get('chunk_index', 0)}"
    return f"text:{hash(doc.get('text', ''))}"


def build_retrieval_query(text: str, *, max_chars: int = 512) -> str:
    """Build a focused retrieval query from a long circular."""
    cleaned = re.sub(r"\s+", " ", text or "").strip()
    if not cleaned:
        return ""

    sentences = re.split(r"(?<=[.!?])\s+", cleaned)
    keywords = (
        "shall",
        "must",
        "require",
        "bank",
        "report",
        "submit",
        "compliance",
        "deadline",
        "within",
        "effective",
        "framework",
        "guideline",
        "circular",
        "regulation",
    )
    scored: List[tuple[int, str]] = []
    for sentence in sentences:
        lower = sentence.lower()
        score = sum(1 for kw in keywords if kw in lower)
        if len(sentence) > 30:
            score += 1
        if score:
            scored.append((score, sentence.strip()))

    if scored:
        scored.sort(key=lambda item: item[0], reverse=True)
        query = " ".join(s for _, s in scored[:4])
        return query[:max_chars]

    return cleaned[:max_chars]


def extract_pdf_text(pdf_path: str) -> List[Dict[str, Any]]:
    """Extract text page-by-page from a PDF.

    Tries ``pypdf`` first and then ``PyPDF2``. Returns a list of page payloads
    so the caller can preserve page numbers when chunking and storing chunks.
    """
    reader = None
    try:
        from pypdf import PdfReader  # type: ignore

        reader = PdfReader(pdf_path, strict=False)
    except ImportError:
        try:
            from PyPDF2 import PdfReader  # type: ignore

            reader = PdfReader(pdf_path, strict=False)
        except ImportError as exc:  # pragma: no cover - depends on environment
            raise RuntimeError("Install pypdf or PyPDF2 to ingest PDF files.") from exc

    pages: List[Dict[str, Any]] = []
    for page_number, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        pages.append({"page": page_number, "text": text})
    return pages


def chunk_text(text: str, chunk_size: int = 900, overlap: int = 150) -> List[str]:
    """Split text into overlapping chunks while preserving sentence flow."""
    cleaned = re.sub(r"\s+", " ", text or "").strip()
    if not cleaned:
        return []

    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive")
    if overlap < 0:
        raise ValueError("overlap cannot be negative")
    if overlap >= chunk_size:
        raise ValueError("overlap must be smaller than chunk_size")

    chunks: List[str] = []
    start = 0
    while start < len(cleaned):
        end = min(len(cleaned), start + chunk_size)
        chunk = cleaned[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(cleaned):
            break
        start = end - overlap
    return chunks


def hash_embedding(text: str, dimensions: int = 128) -> List[float]:
    """Create a deterministic embedding-like vector without external models."""
    if dimensions <= 0:
        raise ValueError("dimensions must be positive")

    vector = [0.0] * dimensions
    tokens = simple_tokenize(text)
    if not tokens:
        return vector

    for token in tokens:
        digest = blake2b(token.encode("utf-8"), digest_size=16).digest()
        bucket = int.from_bytes(digest[:4], "big") % dimensions
        sign = -1.0 if digest[4] % 2 else 1.0
        vector[bucket] += sign

    norm = math.sqrt(sum(value * value for value in vector))
    if norm == 0:
        return vector
    return [value / norm for value in vector]


def cosine_similarity(left: Sequence[float], right: Sequence[float]) -> float:
    if len(left) != len(right):
        raise ValueError("Vectors must have the same length")
    numerator = sum(l * r for l, r in zip(left, right))
    left_norm = math.sqrt(sum(l * l for l in left))
    right_norm = math.sqrt(sum(r * r for r in right))
    if left_norm == 0 or right_norm == 0:
        return 0.0
    return numerator / (left_norm * right_norm)


def current_utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_mongo_client(uri: Optional[str] = None, **kwargs):
    """Create a MongoDB client lazily.

    The URI is taken from ``MONGODB_URI`` or ``MONGO_URI`` when not supplied.
    """
    try:
        from dotenv import load_dotenv  # type: ignore
        from pymongo import MongoClient  # type: ignore
    except ImportError as exc:  # pragma: no cover - depends on environment
        raise RuntimeError("Install pymongo to use the hybrid RAG MongoDB store.") from exc

    if uri is None and not (os.getenv("MONGODB_URI") or os.getenv("MONGO_URI")):
        env_path = Path(__file__).resolve().parents[2] / ".env"
        if env_path.exists():
            load_dotenv(env_path, override=False)

    mongo_uri = uri or os.getenv("MONGODB_URI") or os.getenv("MONGO_URI") or "mongodb://localhost:27017"
    return MongoClient(mongo_uri, **kwargs)


def metadata_filter_query(filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    filters = filters or {}
    query: Dict[str, Any] = {}
    for key, value in filters.items():
        query[f"metadata.{key}"] = value
    return query

