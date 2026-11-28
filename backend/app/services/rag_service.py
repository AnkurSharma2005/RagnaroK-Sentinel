"""Hybrid RAG indexing and retrieval."""
from __future__ import annotations

from functools import lru_cache
from typing import Any, Dict, List, Optional

import os

from langchain_core.prompts import ChatPromptTemplate

from app.core.config import HYBRID_RAG_DATABASE
from app.rag.rag import HybridRAG
from app.rag.utils import build_retrieval_query
from app.services.llm_service import get_chat_llm
from app.services.storage_service import load_rag_documents


@lru_cache(maxsize=1)
def get_rag() -> HybridRAG:
    mongo_uri = os.getenv("MONGODB_URI") or os.getenv("MONGO_URI")
    rag = HybridRAG(mongo_uri=mongo_uri, database_name=HYBRID_RAG_DATABASE)
    rag.ensure_indexes()
    return rag


def build_rag_index(held_out_count: int = 10, max_docs: Optional[int] = None) -> int:
    documents = load_rag_documents(held_out_count=held_out_count, max_docs=max_docs)
    if not documents:
        return 0

    rag = get_rag()
    ingested = 0
    for doc in documents:
        metadata = dict(doc.metadata)
        doc_id = str(metadata.get("circular_id") or metadata.get("ref_num") or f"doc-{ingested}")
        source_file = metadata.get("ref_num") or doc_id
        rag.ingest_text(
            doc.page_content,
            source_file=source_file,
            doc_id=doc_id,
            metadata=metadata,
        )
        ingested += 1
    return ingested


def retrieve_context_for_circular(
    circular_text: str,
    top_k: int = 3,
    metadata: Optional[dict] = None,
) -> str:
    query = build_retrieval_query(circular_text)
    if not query:
        return ""

    metadata_filters = None
    if metadata:
        department = metadata.get("department")
        if department and department != "UNKNOWN":
            metadata_filters = {"department": department}

    try:
        rag = get_rag()
        response = rag.answer(query, top_k=top_k, metadata_filters=metadata_filters)
        return response.get("context", "")
    except Exception as exc:
        print(f"Warning: RAG retrieval failed: {exc}")
        return ""


def _serialize_chunk(doc: Dict[str, Any]) -> Dict[str, Any]:
    score = doc.get("score", doc.get("rrf_score", 0.0))
    return {
        "text": doc.get("text", ""),
        "score": float(score) if score is not None else 0.0,
        "source_file": doc.get("source_file") or doc.get("doc_id") or "unknown",
        "page_number": doc.get("page_number"),
        "sources": list(doc.get("sources") or []),
        "retriever_scores": doc.get("retriever_scores") or {},
    }


def _build_context(results: List[Dict[str, Any]]) -> str:
    lines = []
    for item in results:
        source = item.get("source_file", "unknown")
        page = item.get("page_number", "?")
        text = item.get("text", "")
        lines.append(f"[source:{source}|p.{page}] {text}")
    return "\n\n".join(lines)


def _generate_rag_answer(query: str, context: str, result_count: int) -> str:
    if result_count == 0:
        return (
            "No relevant regulatory documents were retrieved. "
            "Ensure MongoDB is running and build the index with: "
            "`uv run python -m app.cli rag`."
        )

    if not context.strip():
        return "Retrieved chunks contained no usable text."

    prompt = ChatPromptTemplate.from_messages([
        (
            "system",
            "You are a regulatory compliance assistant for a commercial bank. "
            "Answer using ONLY the provided context from RBI/SEBI circulars. "
            "If the context is insufficient, say so clearly. Be concise and cite sources when possible.",
        ),
        (
            "user",
            "Context:\n{context}\n\nQuestion: {query}\n\nAnswer:",
        ),
    ])

    try:
        chain = prompt | get_chat_llm()
        response = chain.invoke({"context": context[:8000], "query": query})
        content = getattr(response, "content", str(response))
        return content.strip() or "The model returned an empty answer."
    except Exception as exc:
        return (
            f"Retrieval succeeded ({result_count} chunks) but answer generation failed: {exc}. "
            "Ensure Ollama is running with the chat model pulled."
        )


def query_rag(
    query: str,
    *,
    top_k: int = 5,
    weights: Optional[Dict[str, float]] = None,
    metadata_filters: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Run hybrid retrieval with configurable weights and generate an LLM answer."""
    rag = get_rag()
    normalized_weights = weights or {
        "dense": 1.0,
        "sparse": 1.0,
        "graph": 1.0,
        "metadata": 1.0,
    }

    raw_results = rag.search(
        query,
        top_k=top_k,
        metadata_filters=metadata_filters,
        weights=normalized_weights,
    )
    results = [_serialize_chunk(doc) for doc in raw_results]
    context = _build_context(results)
    answer = _generate_rag_answer(query, context, len(results))

    return {
        "query": query,
        "answer": answer,
        "results": results,
        "context": context,
        "top_k": top_k,
        "weights": normalized_weights,
    }
