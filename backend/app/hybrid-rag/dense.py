"""Dense PDF retriever backed by MongoDB.

Stores chunk embeddings in MongoDB and uses Atlas vector search when
available, with a deterministic local cosine fallback for portability.
"""
from __future__ import annotations

from hashlib import blake2b
from typing import Any, Dict, List, Optional, Sequence
from uuid import uuid4

try:
    from .utila import (
        chunk_text,
        cosine_similarity,
        current_utc_iso,
        extract_pdf_text,
        get_mongo_client,
        hash_embedding,
        metadata_filter_query,
    )
except ImportError:  # pragma: no cover - enables running from the folder directly
    from utila import (
        chunk_text,
        cosine_similarity,
        current_utc_iso,
        extract_pdf_text,
        get_mongo_client,
        hash_embedding,
        metadata_filter_query,
    )


class DenseMongoRAG:
    def __init__(
        self,
        mongo_uri: Optional[str] = None,
        database_name: str = "hybrid_rag",
        collection_name: str = "dense_chunks",
        vector_index_name: str = "dense_vector_index",
        embedding_dimensions: int = 128,
    ) -> None:
        self.client = get_mongo_client(mongo_uri)
        self.collection = self.client[database_name][collection_name]
        self.vector_index_name = vector_index_name
        self.embedding_dimensions = embedding_dimensions

    def ensure_indexes(self) -> None:
        self.collection.create_index([("source_file", 1), ("page_number", 1)])
        self.collection.create_index([("doc_id", 1), ("chunk_index", 1)], unique=True)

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
                    "embedding": hash_embedding(chunk, self.embedding_dimensions),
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
                "embedding": hash_embedding(chunk, self.embedding_dimensions),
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
        query_vector = hash_embedding(query, self.embedding_dimensions)
        filter_query = metadata_filter_query(filters)

        try:
            pipeline = [
                {
                    "$vectorSearch": {
                        "index": self.vector_index_name,
                        "path": "embedding",
                        "queryVector": query_vector,
                        "numCandidates": max(top_k * 10, 50),
                        "limit": top_k,
                        **({"filter": filter_query} if filter_query else {}),
                    }
                },
                {
                    "$project": {
                        "_id": 1,
                        "doc_id": 1,
                        "source_file": 1,
                        "page_number": 1,
                        "chunk_index": 1,
                        "text": 1,
                        "metadata": 1,
                        "score": {"$meta": "vectorSearchScore"},
                    }
                },
            ]
            return list(self.collection.aggregate(pipeline))
        except Exception:
            return self._fallback_search(query_vector, top_k=top_k, filters=filters)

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
            "retriever": "dense",
            "results": results,
            "context": "\n\n".join(context),
        }

    def _fallback_search(
        self,
        query_vector: Sequence[float],
        *,
        top_k: int,
        filters: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        filter_query = metadata_filter_query(filters)
        cursor = self.collection.find(filter_query or {})
        scored: List[Dict[str, Any]] = []
        for item in cursor:
            score = cosine_similarity(query_vector, item.get("embedding", []))
            if score <= 0:
                continue
            item = dict(item)
            item["score"] = score
            scored.append(item)
        scored.sort(key=lambda row: row["score"], reverse=True)
        return scored[:top_k]

    @staticmethod
    def _chunk_id(doc_id: str, page_number: int, chunk_index: int, chunk: str) -> str:
        digest = blake2b(chunk.encode("utf-8"), digest_size=12).hexdigest()
        return f"dense:{doc_id}:{page_number}:{chunk_index}:{digest}"
