"""Compliance readiness calculations."""
from __future__ import annotations

import datetime
import json
from typing import Any, Dict, List

from app.core.config import DEPT_REGISTRY_FILE
from app.core.database import get_pipeline_connection


def parse_and_check_overdue(due_date_str: str, status: str) -> bool:
    if status == "VERIFIED_PASS" or not due_date_str:
        return False

    months_map = {
        "january": 1, "february": 2, "march": 3, "april": 4, "may": 5, "june": 6,
        "july": 7, "august": 8, "september": 9, "october": 10, "november": 11, "december": 12,
        "jan": 1, "feb": 2, "mar": 3, "apr": 4, "jun": 6, "jul": 7, "aug": 8, "sep": 9,
        "oct": 10, "nov": 11, "dec": 12,
    }

    cleaned = due_date_str.strip().lower().replace(",", " ").replace(".", " ")
    parts = cleaned.split()
    current_date = datetime.date.today()

    try:
        month = next((months_map[part] for part in parts if part in months_map), None)
        year = next((int(part) for part in parts if part.isdigit() and len(part) == 4), None)
        day = next(
            (int(part) for part in parts if part.isdigit() and 1 <= int(part) <= 31 and int(part) != year),
            1,
        )
        if month and year:
            return datetime.date(year, month, day) < current_date
    except Exception:
        pass
    return False


def get_readiness_stats() -> Dict[str, Any]:
    conn = get_pipeline_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM maps")
    maps_rows = [dict(row) for row in cursor.fetchall()]
    conn.close()

    registry: dict = {}
    if DEPT_REGISTRY_FILE.exists():
        try:
            registry = json.loads(DEPT_REGISTRY_FILE.read_text(encoding="utf-8")).get("departments", {})
        except Exception:
            pass

    dept_stats: Dict[str, dict] = {
        name: {
            "name": name,
            "total_obligations": 0,
            "compliant": 0,
            "overdue": 0,
            "missing_evidence": 0,
            "readiness_score": 100,
            "status": "HEALTHY",
        }
        for name in registry.keys()
    }

    if not dept_stats:
        for name in ["IT Security", "Risk Management", "Operations", "Compliance"]:
            dept_stats[name] = {
                "name": name,
                "total_obligations": 0,
                "compliant": 0,
                "overdue": 0,
                "missing_evidence": 0,
                "readiness_score": 100,
                "status": "HEALTHY",
            }

    for row in maps_rows:
        assigned_depts: List[str] = []
        if row.get("assigned_departments"):
            try:
                assigned_depts = json.loads(row["assigned_departments"])
            except Exception:
                pass

        status = row.get("status")
        due_date = row.get("due_date", "")

        for dept in assigned_depts:
            normalized = "IT Security" if dept == "IT" else dept
            if normalized not in dept_stats:
                dept_stats[normalized] = {
                    "name": normalized,
                    "total_obligations": 0,
                    "compliant": 0,
                    "overdue": 0,
                    "missing_evidence": 0,
                    "readiness_score": 100,
                    "status": "HEALTHY",
                }

            stats = dept_stats[normalized]
            stats["total_obligations"] += 1
            if status == "VERIFIED_PASS":
                stats["compliant"] += 1
            else:
                if status not in ["PENDING_VERIFICATION", "VERIFIED_PASS"]:
                    stats["missing_evidence"] += 1
                if parse_and_check_overdue(due_date, status):
                    stats["overdue"] += 1

    assessed = 0
    healthy = 0
    critical = 0
    score_sum = 0

    for stats in dept_stats.values():
        total = stats["total_obligations"]
        if total > 0:
            assessed += 1
            score = 25 + int(75 * (stats["compliant"] / total))
            stats["readiness_score"] = score
            score_sum += score
            if score < 70:
                stats["status"] = "CRITICAL"
                critical += 1
            else:
                stats["status"] = "HEALTHY"
                healthy += 1
        else:
            stats["readiness_score"] = 100
            stats["status"] = "HEALTHY"

    overall = int(score_sum / assessed) if assessed > 0 else 100
    return {
        "departments": list(dept_stats.values()),
        "overall_readiness": overall,
        "healthy_departments": healthy,
        "critical_departments": critical,
        "departments_assessed": assessed,
    }
