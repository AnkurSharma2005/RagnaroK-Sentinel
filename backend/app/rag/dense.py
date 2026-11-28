"""Dense vector retrieval over the unified chunk store."""
from __future__ import annotations

from typing import Any, Dict, List, Optional, Sequence

from .store import ChunkStore
from .utils import cosine_similarity, metadata_filter_query


class DenseRetriever:
    def __init__(
        self,
        store: ChunkStore,
        *,
        vector_index_name: str = "chunk_vector_index",
    ) -> None:
        self.store = store
        self.collection = store.chunks
        self.vector_index_name = vector_index_name
        self.embedder = store.embedder

    def search(
        self,
        query: str,
        *,
        top_k: int = 5,
        filters: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        query_vector = self.embedder.embed(query)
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
                        "chunk_id": 1,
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

    def _fallback_search(
        self,
        query_vector: Sequence[float],
        *,
        top_k: int,
        filters: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        filter_query = metadata_filter_query(filters)
        projection = {
            "_id": 1,
            "chunk_id": 1,
            "doc_id": 1,
            "source_file": 1,
            "page_number": 1,
            "chunk_index": 1,
            "text": 1,
            "metadata": 1,
            "embedding": 1,
        }
        scored: List[Dict[str, Any]] = []
        for item in self.collection.find(filter_query or {}, projection):
            score = cosine_similarity(query_vector, item.get("embedding", []))
            if score <= 0:
                continue
            row = dict(item)
            row.pop("embedding", None)
            row["score"] = score
            scored.append(row)
        scored.sort(key=lambda row: row["score"], reverse=True)
        return scored[:top_k]
