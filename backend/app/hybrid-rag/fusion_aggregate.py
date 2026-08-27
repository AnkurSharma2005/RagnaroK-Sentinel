"""Fusion Layer 2: Score Aggregation, Weighted Ranking, and De-duplication.

Combines document lists from different sources (or the output of Layer 1),
applies user-specified weights, performs de-duplication, and produces the
final ranked list of documents.
"""
from collections import defaultdict
from typing import Any, Dict, List, Optional, Sequence


def score_aggregate_fusion(
    sources: Dict[str, Sequence[Dict[str, Any]]],
    *,
    weights: Optional[Dict[str, float]] = None,
    top_k: int = 5,
) -> List[Dict[str, Any]]:
    """Aggregates search scores, applies weights, de-duplicates, and ranks documents.

    Args:
        sources: A dictionary mapping source names (e.g. 'dense', 'sparse', 'reranked')
            to sequences of document dictionaries.
        weights: A dictionary of weights per source. Defaults to 1.0 for each source if not provided.
        top_k: The final number of documents to return.

    Returns:
        A list of de-duplicated, score-aggregated, and ranked document dictionaries.
    """
    weights = weights or {}
    merged: Dict[str, Dict[str, Any]] = {}
    aggregated_scores: Dict[str, float] = defaultdict(float)

    for source_name, documents in sources.items():
        weight = float(weights.get(source_name, 1.0))
        for document in documents:
            doc_id = str(
                document.get("_id")
                or document.get("id")
                or f"{source_name}:{hash(document.get('text', ''))}"
            )
            
            # The base score can be either the original score or an RRF score
            base_score = float(document.get("score", 0.0))
            
            # Aggregate weighted score
            aggregated_scores[doc_id] += base_score * weight

            if doc_id not in merged:
                merged[doc_id] = dict(document)

            # De-duplicate and combine sources list
            existing_sources = merged[doc_id].get("sources", [])
            merged[doc_id]["sources"] = sorted(set(existing_sources) | {source_name})

    # Sort documents by their final aggregated score
    ranked = sorted(aggregated_scores.items(), key=lambda item: item[1], reverse=True)[:top_k]

    output: List[Dict[str, Any]] = []
    for doc_id, score in ranked:
        document = dict(merged[doc_id])
        document["score"] = score
        output.append(document)

    return output
