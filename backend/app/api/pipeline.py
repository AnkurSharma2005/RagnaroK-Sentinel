"""On-demand compliance pipeline step trigger routes."""
from fastapi import APIRouter, Depends, HTTPException
from app.api.deps import get_current_user
from app.services.pipeline_service import PipelineService

router = APIRouter(prefix="/api/pipeline", tags=["pipeline"])
_pipeline = PipelineService()

@router.post("/route")
def route_maps(_current_user: dict = Depends(get_current_user)):
    try:
        _pipeline.route_maps()
        return {"status": "success", "message": "Step 4: Consensus Routing completed successfully."}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

@router.post("/propose")
def propose_executions(_current_user: dict = Depends(get_current_user)):
    try:
        _pipeline.propose_executions()
        return {"status": "success", "message": "Step 5: Execution Proposal generation completed successfully."}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

@router.post("/verify")
def verify_maps(_current_user: dict = Depends(get_current_user)):
    try:
        processed = _pipeline.verify_maps()
        return {"status": "success", "message": f"Step 6: Autonomous Verification completed. Processed {processed} MAP(s)."}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
