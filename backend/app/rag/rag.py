"""Hybrid RAG orchestrator for dense, sparse, graph, and metadata retrieval."""
from __future__ import annotations

from typing import Any, Dict, List, Optional

try:
    from .dense import DenseRetriever
    from .fusion_rerank import reciprocal_rank_fusion
    from .graph import GraphRetriever
    from .metadata import MetadataRetriever
    from .sparse import SparseRetriever
    from .store import ChunkStore
except ImportError:  # pragma: no cover - enables running from the folder directly
    from dense import DenseRetriever
    from fusion_rerank import reciprocal_rank_fusion
    from graph import GraphRetriever
    from metadata import MetadataRetriever
    from sparse import SparseRetriever
    from store import ChunkStore


class HybridRAG:
    def __init__(
        self,
        mongo_uri: Optional[str] = None,
        database_name: str = "hybrid_rag",
        vector_index_name: str = "chunk_vector_index",
    ) -> None:
        self.store = ChunkStore(mongo_uri=mongo_uri, database_name=database_name)
        self.dense = DenseRetriever(self.store, vector_index_name=vector_index_name)
        self.sparse = SparseRetriever(self.store)
        self.graph = GraphRetriever(self.store)
        self.metadata = MetadataRetriever(self.store)

    def ensure_indexes(self) -> None:
        self.store.ensure_indexes()

    def ingest_pdf(
        self,
        pdf_path: str,
        *,
        doc_id: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
        chunk_size: int = 900,
        overlap: int = 150,
    ) -> List[str]:
        return self.store.ingest_pdf(
            pdf_path,
            doc_id=doc_id,
            metadata=metadata,
            chunk_size=chunk_size,
            overlap=overlap,
        )

    def ingest_text(
        self,
        text: str,
        *,
        source_file: str = "inline-text",
        doc_id: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
        chunk_size: int = 900,
        overlap: int = 150,
    ) -> List[str]:
        return self.store.ingest_text(
            text,
            source_file=source_file,
            doc_id=doc_id,
            metadata=metadata,
            chunk_size=chunk_size,
            overlap=overlap,
        )

    def search(
        self,
        query: str,
        *,
        top_k: int = 5,
        metadata_filters: Optional[Dict[str, Any]] = None,
        graph_hops: int = 1,
        weights: Optional[Dict[str, float]] = None,
    ) -> List[Dict[str, Any]]:
        weights = weights or {
            "dense": 1.2,
            "sparse": 1.0,
            "graph": 0.8,
            "metadata": 0.6,
        }

        candidate_k = max(top_k * 4, 20)
        sources = {
            "dense": self.dense.search(query, top_k=candidate_k, filters=metadata_filters),
            "sparse": self.sparse.search(query, top_k=candidate_k, filters=metadata_filters),
            "graph": self.graph.search(
                query,
                top_k=candidate_k,
                filters=metadata_filters,
                hops=graph_hops,
            ),
            "metadata": self.metadata.search(
                query=query,
                filters=metadata_filters,
                top_k=candidate_k,
            ),
        }

        return reciprocal_rank_fusion(
            sources,
            k=60,
            top_n=candidate_k,
            weights=weights,
        )[:top_k]

    def answer(
        self,
        query: str,
        *,
        top_k: int = 5,
        metadata_filters: Optional[Dict[str, Any]] = None,
        graph_hops: int = 1,
        weights: Optional[Dict[str, float]] = None,
    ) -> Dict[str, Any]:
        results = self.search(
            query,
            top_k=top_k,
            metadata_filters=metadata_filters,
            graph_hops=graph_hops,
            weights=weights,
        )
        context = [
            f"[source:{item.get('source_file')}|p.{item.get('page_number')}] {item.get('text', '')}"
            for item in results
        ]
        return {
            "query": query,
            "results": results,
            "context": "\n\n".join(context),
        }
