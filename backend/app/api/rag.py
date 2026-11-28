"""Hybrid RAG query routes."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.api.deps import get_current_user
from app.services.rag_service import query_rag

router = APIRouter(tags=["rag"])


class RagWeights(BaseModel):
    dense: float = Field(1.0, ge=0.0, le=2.0)
    sparse: float = Field(1.0, ge=0.0, le=2.0)
    graph: float = Field(1.0, ge=0.0, le=2.0)
    metadata: float = Field(1.0, ge=0.0, le=2.0)


class RagQueryRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    top_k: int = Field(5, ge=1, le=15)
    weights: RagWeights = Field(default_factory=RagWeights)


@router.post("/api/rag/query")
def rag_query(body: RagQueryRequest, _current_user: dict = Depends(get_current_user)):
    weight_values = body.weights.model_dump()
    if not any(weight_values.values()):
        raise HTTPException(
            status_code=400,
            detail="At least one retriever weight must be greater than 0.",
        )

    try:
        return query_rag(
            query=body.query.strip(),
            top_k=body.top_k,
            weights=weight_values,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"RAG query failed: {exc}") from exc
