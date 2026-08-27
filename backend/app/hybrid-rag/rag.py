"""Hybrid RAG orchestrator for dense, sparse, graph, and metadata retrieval."""
from __future__ import annotations

from collections import defaultdict
from typing import Any, Dict, List, Optional, Sequence, Tuple

try:
    from .dense import DenseMongoRAG
    from .fusion_aggregate import score_aggregate_fusion
    from .fusion_rerank import reciprocal_rank_fusion
    from .graph import GraphMongoRAG
    from .metadata import MetadataMongoRAG
    from .sparse import SparseMongoRAG
except ImportError:  # pragma: no cover - enables running from the folder directly
    from dense import DenseMongoRAG
    from fusion_aggregate import score_aggregate_fusion
    from fusion_rerank import reciprocal_rank_fusion
    from graph import GraphMongoRAG
    from metadata import MetadataMongoRAG
    from sparse import SparseMongoRAG


class HybridRAG:
    def __init__(
        self,
        mongo_uri: Optional[str] = None,
        database_name: str = "hybrid_rag",
        dense_collection_name: str = "dense_chunks",
        sparse_collection_name: str = "sparse_chunks",
        graph_node_collection_name: str = "graph_nodes",
        graph_edge_collection_name: str = "graph_edges",
        metadata_collection_name: str = "metadata_chunks",
    ) -> None:
        self.dense = DenseMongoRAG(mongo_uri, database_name, dense_collection_name)
        self.sparse = SparseMongoRAG(mongo_uri, database_name, sparse_collection_name)
        self.graph = GraphMongoRAG(
            mongo_uri,
            database_name,
            graph_node_collection_name,
            graph_edge_collection_name,
        )
        self.metadata = MetadataMongoRAG(mongo_uri, database_name, metadata_collection_name)

    def ensure_indexes(self) -> None:
        self.dense.ensure_indexes()
        self.sparse.ensure_indexes()
        self.graph.ensure_indexes()
        self.metadata.ensure_indexes()

    def ingest_pdf(
        self,
        pdf_path: str,
        *,
        doc_id: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
        chunk_size: int = 900,
        overlap: int = 150,
    ) -> Dict[str, List[str]]:
        return {
            "dense": self.dense.ingest_pdf(pdf_path, doc_id=doc_id, metadata=metadata, chunk_size=chunk_size, overlap=overlap),
            "sparse": self.sparse.ingest_pdf(pdf_path, doc_id=doc_id, metadata=metadata, chunk_size=chunk_size, overlap=overlap),
            "graph": self.graph.ingest_pdf(pdf_path, doc_id=doc_id, metadata=metadata, chunk_size=chunk_size, overlap=overlap),
            "metadata": self.metadata.ingest_pdf(pdf_path, doc_id=doc_id, metadata=metadata, chunk_size=chunk_size, overlap=overlap),
        }

    def ingest_text(
        self,
        text: str,
        *,
        source_file: str = "inline-text",
        doc_id: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
        chunk_size: int = 900,
        overlap: int = 150,
    ) -> Dict[str, List[str]]:
        return {
            "dense": self.dense.ingest_text(text, source_file=source_file, doc_id=doc_id, metadata=metadata, chunk_size=chunk_size, overlap=overlap),
            "sparse": self.sparse.ingest_text(text, source_file=source_file, doc_id=doc_id, metadata=metadata, chunk_size=chunk_size, overlap=overlap),
            "graph": self.graph.ingest_text(text, source_file=source_file, doc_id=doc_id, metadata=metadata, chunk_size=chunk_size, overlap=overlap),
            "metadata": self.metadata.ingest_text(text, source_file=source_file, doc_id=doc_id, metadata=metadata, chunk_size=chunk_size, overlap=overlap),
        }

    def search(
        self,
        query: str,
        *,
        top_k: int = 5,
        metadata_filters: Optional[Dict[str, Any]] = None,
        graph_hops: int = 1,
        weights: Optional[Dict[str, float]] = None,
    ) -> List[Dict[str, Any]]:
        weights = weights or {"dense": 1.0, "sparse": 1.0, "graph": 1.0, "metadata": 1.0}

        # Retrieve a candidate pool from each retriever source
        candidate_k = max(top_k * 3, 20)
        sources = {
            "dense": self.dense.search(query, top_k=candidate_k, filters=metadata_filters),
            "sparse": self.sparse.search(query, top_k=candidate_k, filters=metadata_filters),
            "graph": self.graph.search(query, top_k=candidate_k, filters=metadata_filters, hops=graph_hops),
            "metadata": self.metadata.search(query=query, filters=metadata_filters, top_k=candidate_k),
        }

        # Fusion Layer 1: Re-ranking and Merging via Reciprocal Rank Fusion (RRF)
        rrf_candidates = reciprocal_rank_fusion(sources, k=60, top_n=candidate_k)

        # Prepare for Fusion Layer 2: Score Aggregation, Weighted Ranking, and De-duplication.
        # Group RRF candidates back by retriever source to compute weighted scores in Layer 2.
        split_sources: Dict[str, List[Dict[str, Any]]] = {name: [] for name in sources.keys()}
        for doc in rrf_candidates:
            doc_id = str(doc.get("_id") or doc.get("id"))
            for source_name in doc.get("sources", []):
                # Calculate RRF score contribution for this source: 1 / (60 + rank)
                orig_list = sources[source_name]
                rank = -1
                for idx, orig_doc in enumerate(orig_list, start=1):
                    orig_id = str(orig_doc.get("_id") or orig_doc.get("id"))
                    if orig_id == doc_id:
                        rank = idx
                        break
                
                contrib_score = 1.0 / (60.0 + rank) if rank != -1 else doc.get("score", 0.0)
                doc_copy = dict(doc)
                doc_copy["score"] = contrib_score
                split_sources[source_name].append(doc_copy)

        # Fusion Layer 2: Score Aggregation, Weighted Ranking, and De-duplication
        return score_aggregate_fusion(split_sources, weights=weights, top_k=top_k)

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
        context = [f"[source:{item.get('source_file')}] {item.get('text', '')}" for item in results]
        return {
            "query": query,
            "results": results,
            "context": "\n\n".join(context),
        }
