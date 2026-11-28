#!/bin/bash
# Helper script to delete and reset the RagnaroK Sentinel pipeline database.

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT/backend"

# Run the python deletion script inside the uv virtual environment
uv run python scripts/delete_pipeline_db.py
