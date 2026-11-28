"""Readiness dashboard routes."""
from __future__ import annotations

from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.services.readiness_service import get_readiness_stats
from app.services.verification_service import verify_pending_maps

router = APIRouter(tags=["readiness"])


@router.get("/api/readiness")
def readiness_stats(_current_user: dict = Depends(get_current_user)):
    return get_readiness_stats()


@router.post("/api/readiness/recompute")
def recompute_readiness(_current_user: dict = Depends(get_current_user)):
    try:
        processed = verify_pending_maps()
    except Exception as exc:
        processed = 0
        print(f"Error in autonomous verification: {exc}")

    return {"processed": processed, "stats": get_readiness_stats()}
