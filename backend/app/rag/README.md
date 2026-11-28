# RAG (MongoDB hybrid retrieval)

Unified chunk store with dense + sparse + graph + metadata retrieval, fused via weighted RRF.

## Architecture

- **Single `chunks` collection** — each chunk is ingested once with embedding, tokens, and metadata.
- **`graph_edges` collection** — sequential links between chunks (including cross-page).
- **Four search strategies** query the same store; fusion deduplicates by canonical `chunk_id`.
- **Embeddings** — Ollama `nomic-embed-text` via `app.services.llm_service`.

## Setup

```bash
# Pull required Ollama models
ollama pull qwen2.5:7b
ollama pull qwen2.5vl:7b
ollama pull nomic-embed-text

cd backend
# Set MONGODB_URI in .env
uv run python -m app.cli rag
```

For Atlas vector search, create an index named `chunk_vector_index` on the `embedding` field
with dimensions matching `RAG_EMBEDDING_DIMENSIONS` (default `768` for `nomic-embed-text`).

If you previously built the index with a cloud embedder (e.g. 1536 dimensions), rebuild the RAG index after switching to Ollama.

## Environment

| Variable | Default | Purpose |
|----------|---------|---------|
| `MONGODB_URI` | `mongodb://localhost:27017` | MongoDB connection |
| `HYBRID_RAG_DATABASE` | `hybrid_rag` | Database name |
| `OLLAMA_EMBED_MODEL` | `nomic-embed-text` | Embedding model |
| `RAG_EMBEDDING_DIMENSIONS` | `768` | Vector dimensions for Atlas index |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama server URL |

## Manual demo

```bash
cd backend
uv run python -m app.rag.example
```
