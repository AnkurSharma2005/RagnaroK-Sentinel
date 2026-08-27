"""Fusion logic for combining retriever outputs.

Provides a small score-aggregation strategy for merging dense, sparse,
and metadata results into a single ranked list.
"""
from typing import List, Tuple, Dict
from collections import defaultdict
from .utils import Document


def merge_results(results: List[Tuple[Document, float]], weight: float = 1.0):
    return {d.id: score * weight for d, score in results}


def fuse(ranked_lists: Dict[str, List[Tuple[Document, float]]], weights: Dict[str, float] = None, top_k: int = 5):
    weights = weights or {}
    agg: Dict[str, float] = defaultdict(float)
    doc_map: Dict[str, Document] = {}
    for source, lst in ranked_lists.items():
        w = weights.get(source, 1.0)
        for d, s in lst:
            agg[d.id] += float(s) * float(w)
            doc_map[d.id] = d
    # de-duplicate by id and sort
    ranked = sorted(agg.items(), key=lambda x: x[1], reverse=True)[:top_k]
    return [(doc_map[d_id], score) for d_id, score in ranked]
