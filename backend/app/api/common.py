"""Shared helpers for API routers."""
from __future__ import annotations

import json
from typing import Any, Dict, List

MAP_JSON_FIELDS = ["assigned_departments", "execution_proposals", "verification_result", "debate_evaluations"]
GLOBAL_ROLES = {"compliance_officer", "admin", "user"}


def is_global_user(user: str | None) -> bool:
    return not user or user in GLOBAL_ROLES


def parse_map_row(map_row: dict) -> dict:
    map_dict = dict(map_row)
    for field in MAP_JSON_FIELDS:
        if map_dict.get(field):
            try:
                map_dict[field] = json.loads(map_dict[field])
            except Exception:
                pass
    return map_dict


def parse_maps(rows: List[Any]) -> List[dict]:
    return [parse_map_row(row) for row in rows]
