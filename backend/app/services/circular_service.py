"""Circular listing and PDF file resolution."""
from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Dict, List, Optional

from app.api.common import is_global_user, parse_maps
from app.core.config import CIRCULARS_DIR
from app.repositories.circular_repo import CircularRepository
from app.repositories.map_repo import MapRepository
from app.services.pdf_service import generate_circular_pdf_bytes


class CircularService:
    def __init__(self) -> None:
        self._circulars = CircularRepository()
        self._maps = MapRepository()

    def list_for_user(self, user: Optional[str] = None) -> List[Dict[str, Any]]:
        circulars = self._circulars.list_all()
        filtered: List[Dict[str, Any]] = []

        for circ in circulars:
            if not is_global_user(user):
                map_rows = self._maps.list_for_circular(circ["circular_id"], department=user)
            else:
                map_rows = self._maps.list_for_circular(circ["circular_id"])

            maps = parse_maps(map_rows)
            if not is_global_user(user) and not maps:
                continue
            circ["maps"] = maps
            filtered.append(circ)

        return filtered

    def export_pdf_bytes(self, circular_id: str) -> tuple[bytes, str]:
        circular = self._circulars.get_by_id(circular_id)
        if not circular:
            raise ValueError("Circular not found")

        map_rows = self._maps.list_for_circular(circular_id)
        maps = parse_maps(map_rows)
        pdf_data = generate_circular_pdf_bytes(circular, maps)
        safe_title = circular.get("ref_num", "compliance_report").replace("/", "_").replace(" ", "_")
        filename = f"compliance_report_{safe_title}.pdf"
        return pdf_data, filename

    def resolve_pdf_path(self, circular_id: str) -> tuple[Path, str]:
        ref_num = self._circulars.get_ref_num(circular_id)
        if not ref_num:
            raise FileNotFoundError("Circular not found")

        pdf_filename: Optional[str] = None
        if CIRCULARS_DIR.exists():
            for name in os.listdir(CIRCULARS_DIR):
                if name.endswith(".pdf") and (circular_id in name or ref_num in name or name == ref_num):
                    pdf_filename = name
                    break

        if not pdf_filename:
            pdf_filename = f"{ref_num}.pdf"

        pdf_path = CIRCULARS_DIR / pdf_filename
        if not pdf_path.exists() and CIRCULARS_DIR.exists():
            for name in os.listdir(CIRCULARS_DIR):
                if name.startswith(str(circular_id)) and name.endswith(".pdf"):
                    pdf_path = CIRCULARS_DIR / name
                    pdf_filename = name
                    break

        if not pdf_path.exists():
            raise FileNotFoundError("Original PDF file not found on disk")

        return pdf_path, pdf_filename
