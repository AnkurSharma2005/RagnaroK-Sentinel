#!/bin/bash

# Ensure we exit all child processes when this script exits
trap 'kill 0' SIGINT

echo "========================================="
echo "🚀 Starting RAGnarok Sentinel Stack"
echo "========================================="

echo "1. Starting Next.js Frontend on Port 3000..."
cd frontend
npm run dev &
cd ..

if [ "$1" = "--demo" ] || [ "$1" = "--reset" ]; then
    echo "🧹 [DEMO MODE] Reinitializing database and generating a new random circular..."
    cd backend
    uv run python scripts/setup_pipeline_db.py
    echo "📄 Triggering Step 3 (Extraction)..."
    uv run python scripts/trigger_new_circular.py
    echo "🚦 Triggering Step 4 (Routing)..."
    uv run python scripts/run_step4_routing.py
    echo "⚙️  Triggering Step 5 (Proposals)..."
    uv run python scripts/run_step5_propose.py
    cd ..
    echo "✅ Demo data generated successfully!"
    echo "-----------------------------------------"
fi


echo "1. Starting FastAPI Backend on Port 8000..."
cd backend
uv run uvicorn app.main:app --port 8000 &
cd ..



echo "========================================="
echo "✅ Both servers are starting up!"
echo "📡 Backend API: http://localhost:8000"
echo "🖥️  Frontend UI: http://localhost:3000"
echo "🛑 Press Ctrl+C to stop both servers."
echo "========================================="

# Wait indefinitely until Ctrl+C is pressed
wait
