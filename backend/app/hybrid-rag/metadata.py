"""Metadata-based retrieval for PDF chunks stored in MongoDB."""
from __future__ import annotations

from hashlib import blake2b
from typing import Any, Dict, List, Optional
from uuid import uuid4

try:
    from .utila import (
        chunk_text,
        current_utc_iso,
        extract_pdf_text,
        get_mongo_client,
        metadata_filter_query,
        simple_tokenize,
    )
except ImportError:  # pragma: no cover - enables running from the folder directly
    from utila import (
        chunk_text,
        current_utc_iso,
        extract_pdf_text,
        get_mongo_client,
        metadata_filter_query,
        simple_tokenize,
    )



class MetadataMongoRAG:
    def __init__(
        self,
        mongo_uri: Optional[str] = None,
        database_name: str = "hybrid_rag",
        collection_name: str = "metadata_chunks",
    ) -> None:
        self.client = get_mongo_client(mongo_uri)
        self.collection = self.client[database_name][collection_name]

    def ensure_indexes(self) -> None:
        self.collection.create_index([("source_file", 1), ("page_number", 1)])
        self.collection.create_index([("doc_id", 1), ("chunk_index", 1)], unique=True)
        self.collection.create_index([("metadata.department", 1), ("metadata.category", 1)])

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
        self.collection.delete_many({"doc_id": doc_id})
        metadata = dict(metadata or {})
        stored_ids: List[str] = []

        chunk_index = 0
        for page in extract_pdf_text(pdf_path):
            page_number = int(page["page"])
            for chunk in chunk_text(page["text"], chunk_size=chunk_size, overlap=overlap):
                chunk_id = self._chunk_id(doc_id, page_number, chunk_index, chunk)
                payload = {
                    "_id": chunk_id,
                    "doc_id": doc_id,
                    "source_file": pdf_path,
                    "page_number": page_number,
                    "chunk_index": chunk_index,
                    "text": chunk,
                    "tokens": simple_tokenize(chunk),
                    "metadata": metadata,
                    "created_at": current_utc_iso(),
                }
                self.collection.replace_one({"_id": chunk_id}, payload, upsert=True)
                stored_ids.append(chunk_id)
                chunk_index += 1

        return stored_ids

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
        self.collection.delete_many({"doc_id": doc_id})
        metadata = dict(metadata or {})
        stored_ids: List[str] = []

        for chunk_index, chunk in enumerate(chunk_text(text, chunk_size=chunk_size, overlap=overlap)):
            chunk_id = self._chunk_id(doc_id, page_number, chunk_index, chunk)
            payload = {
                "_id": chunk_id,
                "doc_id": doc_id,
                "source_file": source_file,
                "page_number": page_number,
                "chunk_index": chunk_index,
                "text": chunk,
                "tokens": simple_tokenize(chunk),
                "metadata": metadata,
                "created_at": current_utc_iso(),
            }
            self.collection.replace_one({"_id": chunk_id}, payload, upsert=True)
            stored_ids.append(chunk_id)

        return stored_ids

    def search(
        self,
        *,
        filters: Optional[Dict[str, Any]] = None,
        query: Optional[str] = None,
        top_k: int = 5,
    ) -> List[Dict[str, Any]]:
        filter_query = metadata_filter_query(filters)
        scored: List[Dict[str, Any]] = []

        for item in self.collection.find(filter_query or {}):
            score = 0.0
            if query:
                tokens = set(simple_tokenize(item.get("text", "")))
                query_tokens = set(simple_tokenize(query))
                score += float(len(tokens & query_tokens))
            if filters:
                score += float(sum(1 for key, value in filters.items() if item.get("metadata", {}).get(key) == value))
            if score <= 0 and filters:
                score = 1.0
            if score <= 0:
                continue
            item = dict(item)
            item["score"] = score
            scored.append(item)

        scored.sort(key=lambda row: row["score"], reverse=True)
        return scored[:top_k]

    def answer(
        self,
        query: str,
        *,
        filters: Optional[Dict[str, Any]] = None,
        top_k: int = 5,
    ) -> Dict[str, Any]:
        results = self.search(filters=filters, query=query, top_k=top_k)
        context = [f"[p.{item.get('page_number')}] {item.get('text', '')}" for item in results]
        return {
            "query": query,
            "retriever": "metadata",
            "results": results,
            "context": "\n\n".join(context),
        }

    @staticmethod
    def _chunk_id(doc_id: str, page_number: int, chunk_index: int, chunk: str) -> str:
        digest = blake2b(chunk.encode("utf-8"), digest_size=12).hexdigest()
        return f"metadata:{doc_id}:{page_number}:{chunk_index}:{digest}"
