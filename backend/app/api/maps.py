"""MAP evidence and verification routes."""
from __future__ import annotations

import base64
import json
import os
import shutil
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Body, Depends, File, Form, HTTPException, UploadFile

from app.api.deps import get_current_user
from app.core.config import DEPT_REGISTRY_FILE, UPLOAD_DIR
from app.models.enums import PENDING_VERIFICATION
from app.repositories.map_repo import MapRepository
from app.services.evidence_service import verify_image_evidence
from app.services.verification_service import verify_map_by_id
from app.utils.audit import log_audit_event

router = APIRouter(tags=["maps"])
_maps = MapRepository()


def _load_registry() -> dict:
    if not DEPT_REGISTRY_FILE.exists():
        return {}
    try:
        return json.loads(DEPT_REGISTRY_FILE.read_text(encoding="utf-8"))
    except Exception:
        return {}


@router.post("/api/maps/{map_id}/submit-evidence")
async def submit_evidence(
    map_id: int,
    action_taken: str = Form(...),
    sql_query: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    background_tasks: BackgroundTasks = None,
    _current_user: dict = Depends(get_current_user),
):
    row = _maps.get_by_id(map_id)
    if not row:
        raise HTTPException(status_code=404, detail="MAP not found")

    proposals = _maps.get_execution_proposals(map_id)
    assigned_departments = json.loads(row["assigned_departments"]) if row["assigned_departments"] else []

    # If there is a file, we run the vision verification flow
    if file is not None:
        allowed_extensions = {".png", ".jpg", ".jpeg", ".webp"}
        file_ext = os.path.splitext(file.filename)[1].lower()
        if file_ext not in allowed_extensions:
            raise HTTPException(
                status_code=400,
                detail=f"Only image files are allowed ({', '.join(allowed_extensions)})",
            )

        filename = f"{map_id}_{os.path.basename(file.filename)}"
        file_path = UPLOAD_DIR / filename

        try:
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Failed to save evidence file: {exc}") from exc

        relative_path = f"data/evidence_uploads/{filename}"

        try:
            image_base64 = base64.b64encode(file_path.read_bytes()).decode("utf-8")
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Failed to process image file: {exc}") from exc

        verification_outcome = verify_image_evidence(
            image_base64, file_ext, row["requirement"], row["verification_criteria"],
            action_taken=action_taken, sql_query=sql_query or ""
        )
        final_verdict = verification_outcome.get("final_verdict", "VERIFIED_FAIL")
        final_rationale = verification_outcome.get("final_rationale", "No explanation provided.")
        verification_result = {
            "regulatory_verdict": final_verdict,
            "regulatory_rationale": final_rationale,
            "operational_verdict": final_verdict,
            "operational_rationale": final_rationale,
            "final_verdict": final_verdict,
            "final_rationale": final_rationale,
        }

        proposals.append(
            {
                "department": "Upload Agent",
                "reasoning": f"Real-time vision audit completed with verdict: {final_verdict}",
                "sql_query": sql_query or "",
                "action_taken": f"{action_taken} (Uploaded: {file.filename}). Verdict: {final_verdict}",
                "evidence_file_path": relative_path,
                "status": final_verdict,
            }
        )

        _maps.update_evidence(
            map_id,
            json.dumps(proposals),
            final_verdict,
            json.dumps(verification_result),
        )

        if final_verdict == "VERIFIED_PASS":
            registry_data = _load_registry()
            if registry_data:
                updated = False
                for dept in assigned_departments:
                    dept_key = "IT Security" if dept == "IT" else dept
                    if dept_key in registry_data.get("departments", {}):
                        registry_data["departments"][dept_key].setdefault("completed_tasks", []).append(
                            {
                                "requirement": row["requirement"],
                                "circular_id": row["circular_id"],
                                "verified_at": "now",
                            }
                        )
                        updated = True
                if updated:
                    DEPT_REGISTRY_FILE.write_text(json.dumps(registry_data, indent=2), encoding="utf-8")

        log_audit_event(
            actor="Compliance Officer",
            action=f"Uploaded and verified evidence file: {file.filename}",
            target_type="evidence",
            target_id=str(map_id),
            details={
                "Obligation_id": str(map_id),
                "status": final_verdict,
                "file_name": file.filename,
            },
        )

        return {
            "message": "File uploaded and verified successfully",
            "file_path": relative_path,
            "verdict": final_verdict,
            "rationale": final_rationale,
        }
    else:
        # Otherwise, run text-only consensus verification flow
        proposals.append(
            {
                "department": "Human Submitter",
                "reasoning": "Human manual execution and verification data submission.",
                "sql_query": sql_query or "",
                "action_taken": action_taken,
                "status": "Executed by Human",
            }
        )

        _maps.update_evidence(map_id, json.dumps(proposals), PENDING_VERIFICATION)

        log_audit_event(
            actor="Compliance Officer",
            action=f"Evidence added: {action_taken}",
            target_type="evidence",
            target_id=str(map_id),
            details={
                "Obligation_id": str(map_id),
                "status": PENDING_VERIFICATION,
                "department": "Compliance",
            },
        )

        if background_tasks:
            background_tasks.add_task(verify_map_by_id, map_id)

        return {"message": "Evidence submitted and verification triggered"}


@router.post("/api/maps/{map_id}/upload-evidence")
async def upload_evidence(
    map_id: int,
    file: UploadFile = File(...),
    _current_user: dict = Depends(get_current_user),
):
    allowed_extensions = {".png", ".jpg", ".jpeg", ".webp"}
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Only image files are allowed ({', '.join(allowed_extensions)})",
        )

    filename = f"{map_id}_{os.path.basename(file.filename)}"
    file_path = UPLOAD_DIR / filename

    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to save evidence file: {exc}") from exc

    relative_path = f"data/evidence_uploads/{filename}"
    row = _maps.get_by_id(map_id)
    if not row:
        raise HTTPException(status_code=404, detail="MAP not found")

    assigned_departments = json.loads(row["assigned_departments"]) if row["assigned_departments"] else []
    proposals = _maps.get_execution_proposals(map_id)

    try:
        image_base64 = base64.b64encode(file_path.read_bytes()).decode("utf-8")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to process image file: {exc}") from exc

    verification_outcome = verify_image_evidence(
        image_base64, file_ext, row["requirement"], row["verification_criteria"]
    )
    final_verdict = verification_outcome.get("final_verdict", "VERIFIED_FAIL")
    final_rationale = verification_outcome.get("final_rationale", "No explanation provided.")
    verification_result = {
        "regulatory_verdict": final_verdict,
        "regulatory_rationale": final_rationale,
        "operational_verdict": final_verdict,
        "operational_rationale": final_rationale,
        "final_verdict": final_verdict,
        "final_rationale": final_rationale,
    }

    proposals.append(
        {
            "department": "Upload Agent",
            "reasoning": f"Real-time vision audit completed with verdict: {final_verdict}",
            "sql_query": "",
            "action_taken": f"Uploaded evidence file: {file.filename}. Verdict: {final_verdict}",
            "evidence_file_path": relative_path,
            "status": final_verdict,
        }
    )

    _maps.update_evidence(
        map_id,
        json.dumps(proposals),
        final_verdict,
        json.dumps(verification_result),
    )

    if final_verdict == "VERIFIED_PASS":
        registry_data = _load_registry()
        if registry_data:
            updated = False
            for dept in assigned_departments:
                dept_key = "IT Security" if dept == "IT" else dept
                if dept_key in registry_data.get("departments", {}):
                    registry_data["departments"][dept_key].setdefault("completed_tasks", []).append(
                        {
                            "requirement": row["requirement"],
                            "circular_id": row["circular_id"],
                            "verified_at": "now",
                        }
                    )
                    updated = True
            if updated:
                DEPT_REGISTRY_FILE.write_text(json.dumps(registry_data, indent=2), encoding="utf-8")

    try:
        log_audit_event(
            actor="Compliance Officer",
            action=f"Uploaded and verified evidence file: {file.filename}",
            target_type="evidence",
            target_id=str(map_id),
            details={
                "Obligation_id": str(map_id),
                "status": final_verdict,
                "file_name": file.filename,
            },
        )
    except Exception:
        pass

    return {
        "message": "File uploaded and verified successfully",
        "file_path": relative_path,
        "verdict": final_verdict,
        "rationale": final_rationale,
    }
