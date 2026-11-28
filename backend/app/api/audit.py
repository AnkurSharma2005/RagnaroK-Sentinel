"""Audit log routes."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.api.common import is_global_user
from app.api.deps import get_current_user
from app.repositories.audit_repo import AuditRepository

router = APIRouter(tags=["audit"])
_audit = AuditRepository()


@router.get("/api/audit-logs")
def get_audit_logs(user: str | None = None, _current_user: dict = Depends(get_current_user)):
    try:
        department = None if is_global_user(user) else user
        return _audit.list_logs(department=department)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to fetch audit logs: {exc}") from exc
