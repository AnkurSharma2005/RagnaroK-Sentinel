"""PDF parsing and MAP extraction routes."""
from __future__ import annotations

import datetime
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.api.deps import get_current_user
from app.models.enums import PENDING_ROUTING
from app.repositories.audit_repo import AuditRepository
from app.repositories.circular_repo import CircularRepository
from app.repositories.map_repo import MapRepository
from app.services.map_generator import generate_maps_from_circular
from app.services.pdf_service import parse_pdf_from_bytes

router = APIRouter(tags=["pdf"])
_circulars = CircularRepository()
_maps = MapRepository()
_audit = AuditRepository()


@router.post("/api/pdf/parse")
async def parse_pdf(file: UploadFile = File(...), _current_user: dict = Depends(get_current_user)):
    file_ext = __import__("os").path.splitext(file.filename)[1].lower()
    if file_ext != ".pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are allowed for parsing.")

    try:
        content = await file.read()
        parsed_data = parse_pdf_from_bytes(content)
        parsed_data["filename"] = file.filename

        size_mb = f"{len(content) / (1024 * 1024):.2f} MB"
        _audit.log(
            actor="compliance-officer@bank.com",
            action=f"Uploaded document: {file.filename}",
            target_type="document",
            target_id=file.filename,
            details={"Size": size_mb, "Type": "PDF"},
        )

        text_content = "\n".join(page["text"] for page in parsed_data["pages"])
        maps = generate_maps_from_circular(text_content)

        circular_id = str(uuid.uuid4())
        ref_num = file.filename.replace(".pdf", "")
        date_str = datetime.datetime.now().strftime("%B %d, %Y")

        _circulars.upsert(circular_id, ref_num, date_str, "", PENDING_ROUTING)

        for map_obj in maps:
            map_id = _maps.create(
                circular_id=circular_id,
                requirement=map_obj.requirement,
                original_department=map_obj.department,
                due_date=map_obj.due_date,
                verification_criteria=map_obj.verification_criteria,
                clause_reference=map_obj.clause_reference,
                action_type=map_obj.action_type,
                success_metric=map_obj.success_metric,
                evidence_type=map_obj.evidence_type,
                status=PENDING_ROUTING,
            )
            _audit.log(
                actor="System Parser",
                action=f"Extracted MAP obligation: {map_obj.requirement}",
                target_type="obligation",
                target_id=str(map_id),
                details={"Department": map_obj.department, "Due Date": map_obj.due_date},
            )

        return parsed_data
    except Exception as exc:
        import traceback

        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to parse PDF and generate MAPs: {exc}") from exc
