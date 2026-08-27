"""Fusion Layer 1: Re-ranking and Merging.

Implements Reciprocal Rank Fusion (RRF) to merge and re-rank document lists
from multiple retrieval sources.
"""
from typing import Any, Dict, List, Sequence


def reciprocal_rank_fusion(
    sources: Dict[str, Sequence[Dict[str, Any]]],
    *,
    k: int = 60,
    top_n: int = 20,
) -> List[Dict[str, Any]]:
    """Merges multiple ranked lists of documents using Reciprocal Rank Fusion.

    Formula:
        RRF_Score(d) = sum_{s in sources} (1 / (k + rank_s(d)))

    Args:
        sources: Dict mapping source names (e.g. 'dense', 'sparse') to lists
            of document dicts.
        k: The constant parameter for RRF (typically 60).
        top_n: The number of merged documents to return.

    Returns:
        A list of merged and re-ranked document dicts. Each document contains
        a 'score' (its RRF score) and a 'sources' list indicating which
        retrievers returned it.
    """
    merged: Dict[str, Dict[str, Any]] = {}
    rrf_scores: Dict[str, float] = {}

    for source_name, documents in sources.items():
        for rank, doc in enumerate(documents, start=1):
            doc_id = str(
                doc.get("_id")
                or doc.get("id")
                or f"{source_name}:{hash(doc.get('text', ''))}"
            )

            # RRF score formula component
            score_contribution = 1.0 / (k + rank)
            rrf_scores[doc_id] = rrf_scores.get(doc_id, 0.0) + score_contribution

            if doc_id not in merged:
                # Store a copy of the document to avoid mutating the original
                merged[doc_id] = dict(doc)

            # Accumulate sources
            existing_sources = merged[doc_id].get("sources", [])
            merged[doc_id]["sources"] = sorted(set(existing_sources) | {source_name})

            # Save the individual retriever's score inside doc metadata if needed
            if "retriever_scores" not in merged[doc_id]:
                merged[doc_id]["retriever_scores"] = {}
            merged[doc_id]["retriever_scores"][source_name] = doc.get("score", 0.0)

    # Sort documents by their aggregated RRF score
    ranked = sorted(rrf_scores.items(), key=lambda item: item[1], reverse=True)[:top_n]

    output: List[Dict[str, Any]] = []
    for doc_id, score in ranked:
        document = dict(merged[doc_id])
        document["score"] = score
        document["rrf_score"] = score
        output.append(document)

    return output
