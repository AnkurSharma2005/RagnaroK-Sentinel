"""Audit logging — delegates to AuditRepository."""
from app.repositories.audit_repo import AuditRepository, init_pipeline_db as _init_audit_db

_audit = AuditRepository()


def init_audit_db() -> None:
    _init_audit_db()


def log_audit_event(actor: str, action: str, target_type: str, target_id: str, details: dict) -> None:
    _audit.log(actor, action, target_type, target_id, details)
