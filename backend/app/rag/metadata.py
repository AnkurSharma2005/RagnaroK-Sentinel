"""Metadata-aware retrieval over the unified chunk store."""
from __future__ import annotations

from typing import Any, Dict, List, Optional

from .store import ChunkStore
from .utils import metadata_filter_query, simple_tokenize


class MetadataRetriever:
    def __init__(self, store: ChunkStore) -> None:
        self.store = store
        self.collection = store.chunks

    def search(
        self,
        *,
        query: Optional[str] = None,
        filters: Optional[Dict[str, Any]] = None,
        top_k: int = 5,
    ) -> List[Dict[str, Any]]:
        filter_query = metadata_filter_query(filters)
        query_tokens = set(simple_tokenize(query or ""))
        if not query_tokens and not filters:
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
            score = 0.0
            if query_tokens:
                tokens = set(item.get("tokens") or simple_tokenize(item.get("text", "")))
                overlap = len(query_tokens & tokens)
                if overlap:
                    score += overlap / len(query_tokens)
            if filters:
                metadata = item.get("metadata", {})
                matches = sum(1 for key, value in filters.items() if metadata.get(key) == value)
                if matches:
                    score += matches / len(filters)
            if score <= 0:
                continue
            row = dict(item)
            row.pop("tokens", None)
            row["score"] = score
            scored.append(row)

        scored.sort(key=lambda row: row["score"], reverse=True)
        return scored[:top_k]
