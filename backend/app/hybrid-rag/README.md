# hybrid-rag

MongoDB-backed Hybrid RAG modules for dense, sparse, graph, and metadata retrieval.

Each retriever exposes `ingest_pdf`, `ingest_text`, `search`, and `answer`.

Core files:

- `dense.py` — dense vector retrieval with MongoDB storage and vector-search fallback
- `sparse.py` — sparse keyword retrieval using MongoDB text search
- `graph.py` — graph retrieval with MongoDB nodes and edges
- `metadata.py` — metadata filtering and retrieval
- `rag.py` — hybrid orchestrator that fuses all four sources
- `utils.py` — shared PDF, chunking, embedding, and Mongo helpers

Quick start:

```bash
cd backend/app/hybrid-rag
python example.py
```

Or import the modules from the folder after adding it to your Python path.

The dense retriever stores embeddings in MongoDB and attempts Atlas vector search when the configured index exists. If vector search is unavailable, it falls back to a deterministic cosine similarity scan over the stored chunks.
