"""Dashboard and department registry routes."""
from __future__ import annotations

import json

from fastapi import APIRouter, Depends

from app.api.common import is_global_user
from app.api.deps import get_current_user
from app.core.config import DEPT_REGISTRY_FILE
from app.core.database import get_pipeline_connection

router = APIRouter(tags=["dashboard"])


@router.get("/api/stats")
def get_dashboard_stats(user: str | None = None, _current_user: dict = Depends(get_current_user)):
    conn = get_pipeline_connection()
    cursor = conn.cursor()

    if not is_global_user(user):
        cursor.execute(
            "SELECT status, COUNT(*) as count FROM maps WHERE assigned_departments LIKE ? GROUP BY status",
            (f'%"{user}"%',),
        )
        status_counts = {row["status"]: row["count"] for row in cursor.fetchall()}
        cursor.execute(
            "SELECT COUNT(DISTINCT circular_id) as count FROM maps WHERE assigned_departments LIKE ?",
            (f'%"{user}"%',),
        )
        total_circulars = cursor.fetchone()["count"]
    else:
        cursor.execute("SELECT status, COUNT(*) as count FROM maps GROUP BY status")
        status_counts = {row["status"]: row["count"] for row in cursor.fetchall()}
        cursor.execute("SELECT COUNT(*) as count FROM circulars")
        total_circulars = cursor.fetchone()["count"]

    conn.close()
    return {
        "total_circulars": total_circulars,
        "map_status_breakdown": status_counts,
        "total_maps": sum(status_counts.values()),
    }


@router.get("/api/departments")
def get_departments(_current_user: dict = Depends(get_current_user)):
    if not DEPT_REGISTRY_FILE.exists():
        return {"departments": {}}
    return json.loads(DEPT_REGISTRY_FILE.read_text(encoding="utf-8"))
