"""Circular document persistence."""
from __future__ import annotations

from typing import Any, Dict, List, Optional

from app.core.database import get_pipeline_connection


class CircularRepository:
    def list_all(self) -> List[Dict[str, Any]]:
        conn = get_pipeline_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM circulars ORDER BY date DESC")
        rows = [dict(row) for row in cursor.fetchall()]
        conn.close()
        return rows

    def get_by_id(self, circular_id: str) -> Optional[Dict[str, Any]]:
        conn = get_pipeline_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM circulars WHERE circular_id = ?", (circular_id,))
        row = cursor.fetchone()
        conn.close()
        return dict(row) if row else None

    def get_ref_num(self, circular_id: str) -> Optional[str]:
        conn = get_pipeline_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT ref_num FROM circulars WHERE circular_id = ?", (circular_id,))
        row = cursor.fetchone()
        conn.close()
        return row["ref_num"] if row else None

    def upsert(
        self,
        circular_id: str,
        ref_num: str,
        date: str,
        url: str,
        status: str = "PENDING_ROUTING",
    ) -> None:
        conn = get_pipeline_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT OR REPLACE INTO circulars (circular_id, ref_num, date, url, status)
            VALUES (?, ?, ?, ?, ?)
            """,
            (circular_id, ref_num, date, url, status),
        )
        conn.commit()
        conn.close()
