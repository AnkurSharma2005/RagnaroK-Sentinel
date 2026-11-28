"""FastAPI application entrypoint."""
from dotenv import load_dotenv
import os

load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.audit import router as audit_router
from app.api.auth import router as auth_router
from app.api.circulars import router as circulars_router
from app.api.dashboard import router as dashboard_router
from app.api.maps import router as maps_router
from app.api.pdf import router as pdf_router
from app.api.pipeline import router as pipeline_router
from app.api.pqc_router import router as pqc_router
from app.api.rag import router as rag_router
from app.api.readiness import router as readiness_router
from app.middleware.pqc_middleware import PQCMiddleware

app = FastAPI(title="RagnaroK Sentinel API")

# Include modular API routers
for router in (
    auth_router,
    pqc_router,
    dashboard_router,
    circulars_router,
    maps_router,
    audit_router,
    readiness_router,
    pdf_router,
    pipeline_router,
    rag_router,
):
    app.include_router(router)

app.add_middleware(PQCMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BACKEND_DIR, "data")

# Ensure upload directory exists and mount it statically
UPLOAD_DIR = os.path.join(DATA_DIR, "evidence_uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/data/evidence_uploads", StaticFiles(directory=UPLOAD_DIR), name="evidence_uploads")

@app.on_event("startup")
def startup_event():
    from app.services.pipeline_worker import start_pipeline_worker
    start_pipeline_worker()

@app.get("/health")
def health_check():
    return {"status": "ok"}

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
