"""Reciprocal Rank Fusion for hybrid retrieval."""
from __future__ import annotations

from typing import Any, Dict, List, Optional, Sequence

from .utils import document_key


def reciprocal_rank_fusion(
    sources: Dict[str, Sequence[Dict[str, Any]]],
    *,
    k: int = 60,
    top_n: int = 20,
    weights: Optional[Dict[str, float]] = None,
) -> List[Dict[str, Any]]:
    """Merge ranked lists with weighted Reciprocal Rank Fusion.

    Formula per source *s*:
        RRF_Score(d) += weight_s / (k + rank_s(d))
    """
    weights = weights or {}
    merged: Dict[str, Dict[str, Any]] = {}
    rrf_scores: Dict[str, float] = {}

    for source_name, documents in sources.items():
        weight = float(weights.get(source_name, 1.0))
        for rank, doc in enumerate(documents, start=1):
            doc_id = document_key(doc)
            score_contribution = weight / (k + rank)
            rrf_scores[doc_id] = rrf_scores.get(doc_id, 0.0) + score_contribution

            if doc_id not in merged:
                merged[doc_id] = dict(doc)

            existing_sources = merged[doc_id].get("sources", [])
            merged[doc_id]["sources"] = sorted(set(existing_sources) | {source_name})

            retriever_scores = merged[doc_id].setdefault("retriever_scores", {})
            retriever_scores[source_name] = float(doc.get("score", 0.0))

    ranked = sorted(rrf_scores.items(), key=lambda item: item[1], reverse=True)[:top_n]

    output: List[Dict[str, Any]] = []
    for doc_id, score in ranked:
        document = dict(merged[doc_id])
        document["score"] = score
        document["rrf_score"] = score
        output.append(document)

    return output
