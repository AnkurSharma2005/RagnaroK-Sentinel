"""Example usage and small test harness for the hybrid RAG pipeline."""
try:
    from .rag import HybridRAG
except ImportError:  # pragma: no cover - enables running from the folder directly
    from rag import HybridRAG


def demo():
    rag = HybridRAG(mongo_uri="mongodb://localhost:27017")
    rag.ensure_indexes()
    rag.ingest_text(
        "The quick brown fox jumps over the lazy dog. A fast brown fox leaped across the yard.",
        source_file="demo.txt",
        doc_id="demo-doc",
        metadata={"category": "animal", "department": "research"},
    )
    res = rag.answer("brown fox fast", top_k=3, metadata_filters={"category": "animal"})
    for item in res["results"]:
        print(
            f"{item.get('chunk_id')}\t{item.get('score', 0.0):.3f}\t"
            f"sources={item.get('sources')}\t{item.get('text', '')[:80]}"
        )


if __name__ == "__main__":  # pragma: no cover - manual demo
    demo()
