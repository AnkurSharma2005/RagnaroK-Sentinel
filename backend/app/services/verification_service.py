"""Shared MAP verification logic used by the API and pipeline CLI."""
from __future__ import annotations

import json
import sqlite3
from typing import Any, Dict, List, Optional

from app.agents.verifier_graph import verifier_graph
from app.core.config import DEPT_REGISTRY_FILE, PIPELINE_DB_PATH


def _normalize_department(dept: str) -> str:
    return "IT Security" if dept == "IT" else dept


def _load_registry() -> dict:
    if not DEPT_REGISTRY_FILE.exists():
        return {}
    try:
        return json.loads(DEPT_REGISTRY_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {}


def _save_registry(registry_data: dict) -> None:
    DEPT_REGISTRY_FILE.write_text(json.dumps(registry_data, indent=2), encoding="utf-8")


def _combine_evidence(proposals: List[dict]) -> str:
    lines = []
    for prop in proposals:
        if "action_taken" in prop:
            dept = prop.get("department", "Unknown Dept")
            lines.append(f"[{dept} Evidence]: {prop['action_taken']}")
    return "\n".join(lines) if lines else "No evidence submitted."


def _record_completed_tasks(
    registry_data: dict,
    assigned_departments: List[str],
    requirement: str,
    circular_id: str,
) -> dict:
    departments = registry_data.get("departments", {})
    for dept in assigned_departments:
        dept_key = _normalize_department(dept)
        if dept_key not in departments:
            continue
        task_info = {
            "requirement": requirement,
            "circular_id": circular_id,
            "verified_at": "now",
        }
        departments.setdefault(dept_key, {}).setdefault("completed_tasks", []).append(task_info)
    registry_data["departments"] = departments
    return registry_data


def verify_map_row(row: sqlite3.Row) -> Dict[str, Any]:
    """Run the verifier graph for a single MAP database row."""
    proposals = json.loads(row["execution_proposals"]) if row["execution_proposals"] else []
    
    # Safely extract success_metric
    try:
        success_metric = row["success_metric"]
    except Exception:
        success_metric = "Not specified"
        
    initial_state = {
        "requirement": row["requirement"],
        "verification_criteria": row["verification_criteria"],
        "success_metric": success_metric,
        "evidence": _combine_evidence(proposals),
        "audits_completed": 0,
    }


    try:
        final_state = verifier_graph.invoke(initial_state)
        verification_result = {
            "regulatory_verdict": final_state.get("regulatory_verdict"),
            "regulatory_rationale": final_state.get("regulatory_rationale"),
            "operational_verdict": final_state.get("operational_verdict"),
            "operational_rationale": final_state.get("operational_rationale"),
            "final_verdict": final_state.get("final_verdict"),
            "final_rationale": final_state.get("final_rationale"),
        }
        final_status = final_state.get("final_verdict") or "VERIFICATION_ERROR"
    except Exception as exc:
        verification_result = {"error": str(exc)}
        final_status = "VERIFICATION_ERROR"

    return {
        "verification_result": verification_result,
        "final_status": final_status,
        "assigned_departments": json.loads(row["assigned_departments"]) if row["assigned_departments"] else [],
    }


def verify_map_by_id(map_id: int) -> Optional[str]:
    """Verify one MAP and persist the result. Returns final status or None if missing."""
    conn = sqlite3.connect(PIPELINE_DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM maps WHERE id = ?", (map_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return None

    outcome = verify_map_row(row)
    cursor.execute(
        "UPDATE maps SET verification_result = ?, status = ? WHERE id = ?",
        (json.dumps(outcome["verification_result"]), outcome["final_status"], map_id),
    )
    conn.commit()
    conn.close()

    if outcome["final_status"] == "VERIFIED_PASS":
        registry_data = _load_registry()
        if registry_data:
            registry_data = _record_completed_tasks(
                registry_data,
                outcome["assigned_departments"],
                row["requirement"],
                row["circular_id"],
            )
            _save_registry(registry_data)

    return outcome["final_status"]


def verify_pending_maps() -> int:
    """Verify all MAPs in PENDING_VERIFICATION status. Returns processed count."""
    conn = sqlite3.connect(PIPELINE_DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM maps WHERE status = 'PENDING_VERIFICATION'")
    maps_rows = cursor.fetchall()

    registry_data = _load_registry()
    processed_count = 0

    for row in maps_rows:
        outcome = verify_map_row(row)
        cursor.execute(
            "UPDATE maps SET verification_result = ?, status = ? WHERE id = ?",
            (json.dumps(outcome["verification_result"]), outcome["final_status"], row["id"]),
        )

        if outcome["final_status"] == "VERIFIED_PASS" and registry_data:
            registry_data = _record_completed_tasks(
                registry_data,
                outcome["assigned_departments"],
                row["requirement"],
                row["circular_id"],
            )
        processed_count += 1

    conn.commit()
    conn.close()

    if registry_data and processed_count > 0:
        _save_registry(registry_data)

    return processed_count
