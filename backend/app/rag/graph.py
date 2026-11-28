"""Graph traversal retrieval over the unified chunk store."""
from __future__ import annotations

from collections import deque
from typing import Any, Dict, List, Optional, Set

from .store import ChunkStore
from .utils import metadata_filter_query, simple_tokenize


class GraphRetriever:
    def __init__(self, store: ChunkStore) -> None:
        self.store = store
        self.nodes = store.chunks
        self.edges = store.edges

    def search(
        self,
        query: str,
        *,
        top_k: int = 5,
        filters: Optional[Dict[str, Any]] = None,
        hops: int = 1,
    ) -> List[Dict[str, Any]]:
        if hops < 1:
            hops = 1

        seeds = self._seed_nodes(query, top_k=top_k, filters=filters)
        if not seeds:
            return []

        frontier = deque((seed["_id"], 0) for seed in seeds)
        seen: Set[str] = set()
        scores: Dict[str, float] = {seed["_id"]: float(seed.get("score", 0.0)) for seed in seeds}

        while frontier:
            node_id, depth = frontier.popleft()
            if node_id in seen:
                continue
            seen.add(node_id)
            if depth >= hops:
                continue

            node_doc = self.nodes.find_one({"_id": node_id}, {"doc_id": 1})
            source_doc_id = node_doc.get("doc_id") if node_doc else None
            edge_filter: Dict[str, Any] = {
                "$or": [{"from_node_id": node_id}, {"to_node_id": node_id}],
            }
            if source_doc_id:
                edge_filter["source_doc_id"] = source_doc_id

            for edge in self.edges.find(edge_filter):
                neighbor_id = edge["to_node_id"] if edge["from_node_id"] == node_id else edge["from_node_id"]
                scores[neighbor_id] = scores.get(neighbor_id, 0.0) + float(edge.get("weight", 1.0)) * 0.5
                if neighbor_id not in seen:
                    frontier.append((neighbor_id, depth + 1))

        results: List[Dict[str, Any]] = []
        for node_id, score in sorted(scores.items(), key=lambda item: item[1], reverse=True)[:top_k]:
            node = self.nodes.find_one(
                {"_id": node_id},
                {
                    "_id": 1,
                    "chunk_id": 1,
                    "doc_id": 1,
                    "source_file": 1,
                    "page_number": 1,
                    "chunk_index": 1,
                    "text": 1,
                    "metadata": 1,
                },
            )
            if not node:
                continue
            row = dict(node)
            row["score"] = score
            results.append(row)
        return results

    def _seed_nodes(
        self,
        query: str,
        *,
        top_k: int,
        filters: Optional[Dict[str, Any]] = None,
    ) -> List[Dict[str, Any]]:
        filter_query = metadata_filter_query(filters)
        query_tokens = set(simple_tokenize(query))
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
        for node in self.nodes.find(filter_query or {}, projection):
            tokens = set(node.get("tokens") or simple_tokenize(node.get("text", "")))
            overlap = len(query_tokens & tokens)
            if overlap <= 0:
                continue
            row = dict(node)
            row.pop("tokens", None)
            row["score"] = float(overlap) / len(query_tokens)
            scored.append(row)
        scored.sort(key=lambda row: row["score"], reverse=True)
        return scored[:top_k]
