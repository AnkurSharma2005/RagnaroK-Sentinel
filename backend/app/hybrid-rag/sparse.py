"""Sparse PDF retriever backed by MongoDB text search."""
from __future__ import annotations

from collections import Counter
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


class SparseMongoRAG:
    def __init__(
        self,
        mongo_uri: Optional[str] = None,
        database_name: str = "hybrid_rag",
        collection_name: str = "sparse_chunks",
    ) -> None:
        self.client = get_mongo_client(mongo_uri)
        self.collection = self.client[database_name][collection_name]

    def ensure_indexes(self) -> None:
        self.collection.create_index([("source_file", 1), ("page_number", 1)])
        self.collection.create_index([("doc_id", 1), ("chunk_index", 1)], unique=True)
        self.collection.create_index([("text", "text")])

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
        query: str,
        *,
        top_k: int = 5,
        filters: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        filter_query = metadata_filter_query(filters)

        try:
            pipeline: List[Dict[str, Any]] = []
            if filter_query:
                pipeline.append({"$match": filter_query})
            pipeline.extend(
                [
                    {"$match": {"$text": {"$search": query}}},
                    {"$addFields": {"score": {"$meta": "textScore"}}},
                    {"$sort": {"score": -1}},
                    {"$limit": top_k},
                ]
            )
            results = list(self.collection.aggregate(pipeline))
            return results
        except Exception:
            return self._fallback_search(query, top_k=top_k, filters=filters)

    def answer(
        self,
        query: str,
        *,
        top_k: int = 5,
        filters: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        results = self.search(query, top_k=top_k, filters=filters)
        context = [f"[p.{item.get('page_number')}] {item.get('text', '')}" for item in results]
        return {
            "query": query,
            "retriever": "sparse",
            "results": results,
            "context": "\n\n".join(context),
        }

    def _fallback_search(
        self,
        query: str,
        *,
        top_k: int,
        filters: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        filter_query = metadata_filter_query(filters)
        query_tokens = Counter(simple_tokenize(query))
        scored: List[Dict[str, Any]] = []
        for item in self.collection.find(filter_query or {}):
            tokens = Counter(item.get("tokens", simple_tokenize(item.get("text", ""))))
            score = sum(min(query_tokens[token], tokens[token]) for token in query_tokens)
            if score <= 0:
                continue
            item = dict(item)
            item["score"] = float(score)
            scored.append(item)
        scored.sort(key=lambda row: row["score"], reverse=True)
        return scored[:top_k]

    @staticmethod
    def _chunk_id(doc_id: str, page_number: int, chunk_index: int, chunk: str) -> str:
        digest = blake2b(chunk.encode("utf-8"), digest_size=12).hexdigest()
        return f"sparse:{doc_id}:{page_number}:{chunk_index}:{digest}"
