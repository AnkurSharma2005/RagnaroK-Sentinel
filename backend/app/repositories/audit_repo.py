"""Audit log persistence."""
from __future__ import annotations

import json
from datetime import datetime
from typing import Any, Dict, List, Optional

from app.core.config import PIPELINE_DB_PATH
from app.core.database import get_pipeline_connection


def _ensure_audit_table() -> None:
    import sqlite3

    PIPELINE_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(PIPELINE_DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            actor TEXT NOT NULL,
            action TEXT NOT NULL,
            target_type TEXT NOT NULL,
            target_id TEXT,
            details TEXT,
            timestamp TEXT NOT NULL
        )
    """)
    conn.commit()
    conn.close()


class AuditRepository:
    def list_logs(self, department: Optional[str] = None) -> List[Dict[str, Any]]:
        _ensure_audit_table()
        conn = get_pipeline_connection()
        cursor = conn.cursor()
        if department:
            cursor.execute(
                "SELECT * FROM audit_logs WHERE details LIKE ? ORDER BY id DESC",
                (f'%"{department}"%',),
            )
        else:
            cursor.execute("SELECT * FROM audit_logs ORDER BY id DESC")

        logs = []
        for row in cursor.fetchall():
            log_dict = dict(row)
            if log_dict.get("details"):
                try:
                    log_dict["details"] = json.loads(log_dict["details"])
                except Exception:
                    pass
            logs.append(log_dict)
        conn.close()
        return logs

    def log(
        self,
        actor: str,
        action: str,
        target_type: str,
        target_id: str,
        details: dict,
    ) -> None:
        _ensure_audit_table()
        timestamp = datetime.now().strftime("%d/%m/%Y %H:%M:%S")
        details_str = json.dumps(details)
        conn = get_pipeline_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(
                """
                INSERT INTO audit_logs (actor, action, target_type, target_id, details, timestamp)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (actor, action, target_type, str(target_id), details_str, timestamp),
            )
            conn.commit()
        except Exception as exc:
            print(f"[AUDIT LOG ERROR] Failed to write audit log: {exc}")
        finally:
            conn.close()


def init_pipeline_db() -> None:
    """Create circulars and maps tables."""
    import sqlite3

    PIPELINE_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(PIPELINE_DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS circulars (
            circular_id TEXT PRIMARY KEY,
            ref_num TEXT NOT NULL,
            date TEXT,
            url TEXT,
            status TEXT DEFAULT 'ACTIVE'
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS maps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            circular_id TEXT,
            requirement TEXT NOT NULL,
            original_department TEXT,
            due_date TEXT,
            verification_criteria TEXT,
            assigned_departments TEXT,
            routing_reasoning TEXT,
            execution_proposals TEXT,
            verification_result TEXT,
            debate_evaluations TEXT,
            clause_reference TEXT,
            action_type TEXT,
            success_metric TEXT,
            evidence_type TEXT,
            status TEXT DEFAULT 'PENDING_ROUTING',
            FOREIGN KEY(circular_id) REFERENCES circulars(circular_id)
        )
    """)
    
    # Self-healing migration for existing databases
    cursor.execute("PRAGMA table_info(maps)")
    columns = [col[1] for col in cursor.fetchall()]
    
    new_cols = {
        "debate_evaluations": "TEXT",
        "clause_reference": "TEXT",
        "action_type": "TEXT",
        "success_metric": "TEXT",
        "evidence_type": "TEXT"
    }
    for col_name, col_type in new_cols.items():
        if col_name not in columns:
            cursor.execute(f"ALTER TABLE maps ADD COLUMN {col_name} {col_type}")
        
    conn.commit()
    conn.close()

