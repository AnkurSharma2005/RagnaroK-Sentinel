"""MAP (Measurable Action Point) persistence."""
from __future__ import annotations

import json
from typing import Any, Dict, List, Optional

from app.core.database import get_pipeline_connection


class MapRepository:
    def list_for_circular(
        self,
        circular_id: str,
        department: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        conn = get_pipeline_connection()
        cursor = conn.cursor()
        if department:
            cursor.execute(
                "SELECT * FROM maps WHERE circular_id = ? AND assigned_departments LIKE ?",
                (circular_id, f'%"{department}"%'),
            )
        else:
            cursor.execute("SELECT * FROM maps WHERE circular_id = ?", (circular_id,))
        rows = [dict(row) for row in cursor.fetchall()]
        conn.close()
        return rows

    def list_by_status(self, status: str) -> List[Dict[str, Any]]:
        conn = get_pipeline_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM maps WHERE status = ?", (status,))
        rows = [dict(row) for row in cursor.fetchall()]
        conn.close()
        return rows

    def get_by_id(self, map_id: int) -> Optional[Dict[str, Any]]:
        conn = get_pipeline_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM maps WHERE id = ?", (map_id,))
        row = cursor.fetchone()
        conn.close()
        return dict(row) if row else None

    def create(
        self,
        circular_id: str,
        requirement: str,
        original_department: str,
        due_date: str,
        verification_criteria: str,
        status: str = "PENDING_ROUTING",
        assigned_departments: Optional[str] = None,
        routing_reasoning: Optional[str] = None,
        debate_evaluations: Optional[str] = None,
        clause_reference: Optional[str] = None,
        action_type: Optional[str] = None,
        success_metric: Optional[str] = None,
        evidence_type: Optional[str] = None,
    ) -> int:
        conn = get_pipeline_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO maps (
                circular_id, requirement, original_department, due_date,
                verification_criteria, assigned_departments, routing_reasoning, debate_evaluations,
                clause_reference, action_type, success_metric, evidence_type, status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                circular_id,
                requirement,
                original_department,
                due_date,
                verification_criteria,
                assigned_departments,
                routing_reasoning,
                debate_evaluations,
                clause_reference,
                action_type,
                success_metric,
                evidence_type,
                status,
            ),
        )

        map_id = cursor.lastrowid
        conn.commit()
        conn.close()
        return map_id

    def update_routing(
        self,
        map_id: int,
        assigned_departments: str,
        routing_reasoning: str,
        status: str = "PENDING_PROPOSAL",
        debate_evaluations: Optional[str] = None,
    ) -> None:
        conn = get_pipeline_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE maps
            SET assigned_departments = ?, routing_reasoning = ?, status = ?, debate_evaluations = ?
            WHERE id = ?
            """,
            (assigned_departments, routing_reasoning, status, debate_evaluations, map_id),
        )
        conn.commit()
        conn.close()

    def update_proposals(self, map_id: int, proposals_json: str, status: str) -> None:
        conn = get_pipeline_connection()
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE maps SET execution_proposals = ?, status = ? WHERE id = ?",
            (proposals_json, status, map_id),
        )
        conn.commit()
        conn.close()

    def update_evidence(
        self,
        map_id: int,
        proposals_json: str,
        status: str,
        verification_result: Optional[str] = None,
    ) -> None:
        conn = get_pipeline_connection()
        cursor = conn.cursor()
        if verification_result is not None:
            cursor.execute(
                """
                UPDATE maps SET execution_proposals = ?, status = ?, verification_result = ?
                WHERE id = ?
                """,
                (proposals_json, status, verification_result, map_id),
            )
        else:
            cursor.execute(
                "UPDATE maps SET execution_proposals = ?, status = ? WHERE id = ?",
                (proposals_json, status, map_id),
            )
        conn.commit()
        conn.close()

    def get_execution_proposals(self, map_id: int) -> List[dict]:
        row = self.get_by_id(map_id)
        if not row or not row.get("execution_proposals"):
            return []
        try:
            return json.loads(row["execution_proposals"])
        except Exception:
            return []
