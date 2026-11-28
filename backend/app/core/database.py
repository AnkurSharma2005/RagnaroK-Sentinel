"""Database connection helpers."""
from __future__ import annotations

import sqlite3

from fastapi import HTTPException

from app.core.config import PIPELINE_DB_PATH


def get_pipeline_connection() -> sqlite3.Connection:
    """Return a SQLite connection to the pipeline database."""
    if not PIPELINE_DB_PATH.exists():
        raise HTTPException(status_code=500, detail="Database not initialized")
    conn = sqlite3.connect(PIPELINE_DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn
