"""Application configuration and filesystem paths."""
from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BACKEND_DIR / "data"
PIPELINE_DB_PATH = Path(os.getenv("PIPELINE_DB_PATH", DATA_DIR / "pipeline_state.db"))
RBI_CACHE_DB_PATH = Path(os.getenv("RBI_CACHE_DB_PATH", DATA_DIR / "rbi_cache.db"))
DUMMY_BANK_DB_PATH = Path(os.getenv("DUMMY_BANK_DB_PATH", DATA_DIR / "dummy_bank.db"))
DEPT_REGISTRY_FILE = DATA_DIR / "department_registry.json"
UPLOAD_DIR = DATA_DIR / "evidence_uploads"
CIRCULARS_DIR = DATA_DIR / "circulars"
DOWNLOADS_DIR = DATA_DIR / "downloads"
HYBRID_RAG_DATABASE = os.getenv("HYBRID_RAG_DATABASE", "hybrid_rag")

# Ensure runtime directories exist
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
CIRCULARS_DIR.mkdir(parents=True, exist_ok=True)
DOWNLOADS_DIR.mkdir(parents=True, exist_ok=True)
