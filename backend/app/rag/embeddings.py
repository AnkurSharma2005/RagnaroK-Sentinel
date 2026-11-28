"""Embedding provider for hybrid RAG dense retrieval (delegates to llm_service)."""
from __future__ import annotations

from app.services.llm_service import Embedder, get_embedder

__all__ = ["Embedder", "get_embedder"]
