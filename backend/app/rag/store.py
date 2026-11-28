"""Unified MongoDB chunk store for hybrid RAG."""
from __future__ import annotations

from typing import Any, Dict, List, Optional
from uuid import uuid4

from .embeddings import Embedder, get_embedder
from .utils import (
    canonical_chunk_id,
    chunk_text,
    current_utc_iso,
    extract_pdf_text,
    get_mongo_client,
    simple_tokenize,
)


class ChunkStore:
    """Single source of truth for ingested chunks and sequential graph edges."""

    CHUNKS_COLLECTION = "chunks"
    EDGES_COLLECTION = "graph_edges"

    def __init__(
        self,
        mongo_uri: Optional[str] = None,
        database_name: str = "hybrid_rag",
        embedder: Optional[Embedder] = None,
    ) -> None:
        self.client = get_mongo_client(mongo_uri)
        self.db = self.client[database_name]
        self.chunks = self.db[self.CHUNKS_COLLECTION]
        self.edges = self.db[self.EDGES_COLLECTION]
        self.embedder = embedder or get_embedder()

    def ensure_indexes(self) -> None:
        self.chunks.create_index([("doc_id", 1), ("chunk_index", 1)])
        self.chunks.create_index([("source_file", 1), ("page_number", 1)])
        self.chunks.create_index([("metadata.department", 1), ("metadata.year", 1)])
        self.chunks.create_index([("text", "text")])
        self.edges.create_index([("source_doc_id", 1), ("from_node_id", 1)])
        self.edges.create_index([("source_doc_id", 1), ("to_node_id", 1)])

    def ingest_pdf(
        self,
        pdf_path: str,
        *,
        doc_id: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
        chunk_size: int = 900,
        overlap: int = 150,
    ) -> List[str]:
        doc_id = doc_id or f"pdf-{uuid4().hex}"
        self._clear_document(doc_id)
        metadata = dict(metadata or {})

        page_payloads: List[tuple[int, str]] = []
        for page in extract_pdf_text(pdf_path):
            page_number = int(page["page"])
            for chunk in chunk_text(page["text"], chunk_size=chunk_size, overlap=overlap):
                page_payloads.append((page_number, chunk))

        return self._persist_chunks(
            doc_id=doc_id,
            source_file=pdf_path,
            metadata=metadata,
            page_payloads=page_payloads,
            start_index=0,
        )

    def ingest_text(
        self,
        text: str,
        *,
        source_file: str = "inline-text",
        doc_id: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
        chunk_size: int = 900,
        overlap: int = 150,
        page_number: int = 1,
    ) -> List[str]:
        doc_id = doc_id or f"text-{uuid4().hex}"
        self._clear_document(doc_id)
        metadata = dict(metadata or {})
        page_payloads = [(page_number, chunk) for chunk in chunk_text(text, chunk_size=chunk_size, overlap=overlap)]
        return self._persist_chunks(
            doc_id=doc_id,
            source_file=source_file,
            metadata=metadata,
            page_payloads=page_payloads,
            start_index=0,
        )

    def _clear_document(self, doc_id: str) -> None:
        self.chunks.delete_many({"doc_id": doc_id})
        self.edges.delete_many({"source_doc_id": doc_id})

    def _persist_chunks(
        self,
        *,
        doc_id: str,
        source_file: str,
        metadata: Dict[str, Any],
        page_payloads: List[tuple[int, str]],
        start_index: int,
    ) -> List[str]:
        if not page_payloads:
            return []

        texts = [chunk for _, chunk in page_payloads]
        embeddings = self.embedder.embed_batch(texts)
        stored_ids: List[str] = []
        previous_chunk_id: Optional[str] = None

        for offset, ((page_number, chunk), embedding) in enumerate(zip(page_payloads, embeddings)):
            chunk_index = start_index + offset
            chunk_id = canonical_chunk_id(doc_id, page_number, chunk_index, chunk)
            payload = {
                "_id": chunk_id,
                "chunk_id": chunk_id,
                "doc_id": doc_id,
                "source_file": source_file,
                "page_number": page_number,
                "chunk_index": chunk_index,
                "text": chunk,
                "tokens": simple_tokenize(chunk),
                "embedding": embedding,
                "embedding_provider": self.embedder.provider_name,
                "metadata": metadata,
                "created_at": current_utc_iso(),
            }
            self.chunks.replace_one({"_id": chunk_id}, payload, upsert=True)
            stored_ids.append(chunk_id)

            if previous_chunk_id is not None:
                self.edges.replace_one(
                    {
                        "source_doc_id": doc_id,
                        "from_node_id": previous_chunk_id,
                        "to_node_id": chunk_id,
                    },
                    {
                        "source_doc_id": doc_id,
                        "from_node_id": previous_chunk_id,
                        "to_node_id": chunk_id,
                        "relation": "sequential",
                        "weight": 1.0,
                        "created_at": current_utc_iso(),
                    },
                    upsert=True,
                )
            previous_chunk_id = chunk_id

        return stored_ids
