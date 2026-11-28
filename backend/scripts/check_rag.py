"""Quick health check for the hybrid RAG stack."""
from __future__ import annotations

import os
import sys


def main() -> int:
    from app.rag.embeddings import get_embedder
    from app.rag.fusion_rerank import reciprocal_rank_fusion
    from app.rag.rag import HybridRAG
    from app.rag.utils import build_retrieval_query, canonical_chunk_id, document_key

    embedder = get_embedder()
    print(f"Embedder: {embedder.provider_name} ({embedder.dimensions} dims)")

    chunk = "Banks must submit quarterly risk reports."
    cid = canonical_chunk_id("doc-1", 1, 0, chunk)
    doc_a = {"_id": cid, "chunk_id": cid, "text": chunk, "score": 0.9}
    doc_b = {"_id": cid, "chunk_id": cid, "text": chunk, "score": 0.8}
    fused = reciprocal_rank_fusion({"dense": [doc_a], "sparse": [doc_b]}, top_n=5)
    assert len(fused) == 1, "Fusion dedup failed"
    print(f"Fusion dedup: OK (1 result from 2 sources, key={document_key(doc_a)})")

    query = build_retrieval_query(
        "Dear Sir, Reference circular. Banks shall submit RAR quarterly via XBRL within 15 days."
    )
    print(f"Retrieval query: {query[:80]}...")

    uri = os.getenv("MONGODB_URI") or os.getenv("MONGO_URI") or "mongodb://localhost:27017"
    try:
        rag = HybridRAG(mongo_uri=uri)
        rag.ensure_indexes()
        count = rag.store.chunks.estimated_document_count()
        print(f"MongoDB: connected ({count} chunks indexed)")
    except Exception as exc:
        print(f"MongoDB: unavailable ({exc})")
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
