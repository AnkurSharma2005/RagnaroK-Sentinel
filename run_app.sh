#!/bin/bash

trap 'kill 0' SIGINT

ROOT="$(cd "$(dirname "$0")" && pwd)"
export PATH="$HOME/.local/bin:$PATH"

echo "========================================="
echo "Starting RAGnarok Sentinel Stack"
echo "========================================="

echo "Syncing backend dependencies..."
cd "$ROOT/backend"
uv sync --quiet

echo "Checking Ollama..."
if ! curl -sf http://localhost:11434/api/tags >/dev/null 2>&1; then
    echo "WARNING: Ollama is not reachable at http://localhost:11434."
    echo "Start Ollama and pull models before running the pipeline:"
    echo "  ollama pull qwen2.5:7b"
    echo "  ollama pull qwen2.5vl:7b"
    echo "  ollama pull nomic-embed-text"
fi

if [ "$1" = "--demo" ] || [ "$1" = "--reset" ]; then
    echo "[DEMO MODE] Reinitializing database and running pipeline..."
    uv run python -m app.cli demo
    echo "Demo data generated successfully!"
    echo "-----------------------------------------"
fi

echo "Starting FastAPI Backend on Port 8000..."
uv run uvicorn app.main:app --port 8000 &
BACKEND_PID=$!
cd "$ROOT"

echo "Waiting for backend to be ready..."
READY=0
for _ in $(seq 1 90); do
    if curl -sf http://localhost:8000/health >/dev/null 2>&1; then
        READY=1
        echo "Backend is ready."
        break
    fi
    if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
        echo "Backend process exited before becoming ready."
        exit 1
    fi
    sleep 1
done

if [ "$READY" -ne 1 ]; then
    echo "Backend did not become ready within 90 seconds."
    kill "$BACKEND_PID" 2>/dev/null
    exit 1
fi

echo "Installing frontend dependencies..."
cd "$ROOT/frontend"
npm install --quiet

echo "Starting Next.js Frontend on Port 3000..."
npm run dev &
cd "$ROOT"

echo "========================================="
echo "Both servers are starting up!"
echo "Backend API: http://localhost:8000"
echo "Frontend UI: http://localhost:3000"
echo "Press Ctrl+C to stop both servers."
echo "========================================="

wait
