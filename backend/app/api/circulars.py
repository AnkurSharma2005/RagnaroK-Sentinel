"""Circular document routes."""
from __future__ import annotations

import os
import shutil

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, Response

from app.api.deps import get_current_user
from app.core.config import CIRCULARS_DIR
from app.repositories.audit_repo import AuditRepository
from app.services.circular_service import CircularService

router = APIRouter(tags=["circulars"])
_circular_service = CircularService()
_audit = AuditRepository()


@router.get("/api/circulars")
def get_circulars(user: str | None = None, _current_user: dict = Depends(get_current_user)):
    return _circular_service.list_for_user(user)


@router.get("/api/circulars/{circular_id}/export-pdf")
def export_circular_pdf(circular_id: str, _current_user: dict = Depends(get_current_user)):
    try:
        pdf_data, filename = _circular_service.export_pdf_bytes(circular_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF: {exc}") from exc

    return Response(
        content=pdf_data,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/api/circulars/{circular_id}/pdf")
def get_circular_pdf(circular_id: str, _current_user: dict = Depends(get_current_user)):
    try:
        pdf_path, pdf_filename = _circular_service.resolve_pdf_path(circular_id)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    return FileResponse(pdf_path, media_type="application/pdf", filename=pdf_filename)


@router.post("/api/circulars/upload")
async def upload_circular(file: UploadFile = File(...), _current_user: dict = Depends(get_current_user)):
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext != ".pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are allowed for circulars.")

    file_path = CIRCULARS_DIR / file.filename
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to save circular file: {exc}") from exc

    try:
        size_mb = f"{file_path.stat().st_size / (1024 * 1024):.1f} MB"
    except Exception:
        size_mb = "0.8 MB"

    _audit.log(
        actor="compliance-officer@bank.com",
        action=f"Uploaded document: {file.filename}",
        target_type="document",
        target_id=file.filename,
        details={"Size": size_mb, "Type": "PDF"},
    )

    return {
        "message": "Circular uploaded successfully",
        "filename": file.filename,
        "file_path": f"data/circulars/{file.filename}",
    }
