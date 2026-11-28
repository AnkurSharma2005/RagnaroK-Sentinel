"""Sparse keyword retrieval over the unified chunk store."""
from __future__ import annotations

from collections import Counter
from typing import Any, Dict, List, Optional

from .store import ChunkStore
from .utils import metadata_filter_query, simple_tokenize


class SparseRetriever:
    def __init__(self, store: ChunkStore) -> None:
        self.store = store
        self.collection = store.chunks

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
                            "score": 1,
                        }
                    },
                ]
            )
            return list(self.collection.aggregate(pipeline))
        except Exception:
            return self._fallback_search(query, top_k=top_k, filters=filters)

    def _fallback_search(
        self,
        query: str,
        *,
        top_k: int,
        filters: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        filter_query = metadata_filter_query(filters)
        query_tokens = Counter(simple_tokenize(query))
        if not query_tokens:
            return []

        projection = {
            "_id": 1,
            "chunk_id": 1,
            "doc_id": 1,
            "source_file": 1,
            "page_number": 1,
            "chunk_index": 1,
            "text": 1,
            "metadata": 1,
            "tokens": 1,
        }
        scored: List[Dict[str, Any]] = []
        for item in self.collection.find(filter_query or {}, projection):
            tokens = Counter(item.get("tokens") or simple_tokenize(item.get("text", "")))
            score = sum(min(query_tokens[token], tokens[token]) for token in query_tokens)
            if score <= 0:
                continue
            row = dict(item)
            row.pop("tokens", None)
            row["score"] = float(score)
            scored.append(row)
        scored.sort(key=lambda row: row["score"], reverse=True)
        return scored[:top_k]
