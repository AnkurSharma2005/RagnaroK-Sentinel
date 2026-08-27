from fastapi import FastAPI, HTTPException, Body, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import json
import os
import shutil
from app.api.auth import router as auth_router

app = FastAPI(title="RagnaroK Sentinel API")

# Register authentication routes
app.include_router(auth_router)

# Setup CORS to allow frontend connections
import psycopg2
from psycopg2.extras import DictCursor
import json
import os
from dotenv import load_dotenv
load_dotenv()

app = FastAPI(title="RagnaroK Sentinel API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BACKEND_DIR, "data")
DB_PATH = os.path.join(DATA_DIR, "pipeline_state.db")
DEPT_REGISTRY_FILE = os.path.join(DATA_DIR, "department_registry.json")

# Ensure upload directory exists and mount it statically
UPLOAD_DIR = os.path.join(DATA_DIR, "evidence_uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/data/evidence_uploads", StaticFiles(directory=UPLOAD_DIR), name="evidence_uploads")

def get_db_connection():
    db_url = os.environ.get("DATABASE_URL")
    if not db_url:
        raise HTTPException(status_code=500, detail="DATABASE_URL not set")
    conn = psycopg2.connect(db_url)
    return conn

@app.get("/api/stats")
def get_dashboard_stats():
    """Return high level stats for the dashboard."""
    conn = get_db_connection()
    cursor = conn.cursor(cursor_factory=DictCursor)
    
    cursor.execute("SELECT status, COUNT(*) as count FROM maps GROUP BY status")
    status_counts = {row["status"]: row["count"] for row in cursor.fetchall()}
    
    cursor.execute("SELECT COUNT(*) as count FROM circulars")
    total_circulars = cursor.fetchone()["count"]
    
    conn.close()
    
    return {
        "total_circulars": total_circulars,
        "map_status_breakdown": status_counts,
        "total_maps": sum(status_counts.values())
    }

@app.get("/api/circulars")
def get_circulars():
    """Return all circulars with their associated MAPs."""
    conn = get_db_connection()
    cursor = conn.cursor(cursor_factory=DictCursor)
    
    cursor.execute("SELECT * FROM circulars ORDER BY date DESC")
    circulars = [dict(row) for row in cursor.fetchall()]
    
    for circ in circulars:
        cursor.execute("SELECT * FROM maps WHERE circular_id = %s", (circ["circular_id"],))
        maps = []
        for map_row in cursor.fetchall():
            map_dict = dict(map_row)
            for field in ["assigned_departments", "execution_proposals", "verification_result"]:
                if map_dict.get(field):
                    try:
                        map_dict[field] = json.loads(map_dict[field])
                    except:
                        pass
            maps.append(map_dict)
        circ["maps"] = maps
        
    conn.close()
    return circulars

@app.post("/api/maps/{map_id}/submit-evidence")
def submit_evidence(map_id: int, payload: dict = Body(...)):
    """Allow a human to override/approve AI proposals and submit execution evidence."""
    conn = get_db_connection()
    cursor = conn.cursor(cursor_factory=DictCursor)
    
    cursor.execute("SELECT execution_proposals FROM maps WHERE id = %s", (map_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="MAP not found")
        
    try:
        proposals = json.loads(row["execution_proposals"]) if row["execution_proposals"] else []
    except:
        proposals = []
        
    # Append the human evidence
    human_evidence = {
        "department": payload.get("department", "Human Submitter"),
        "reasoning": "Human manual execution and verification data submission.",
        "sql_query": payload.get("sql_query", ""),
        "action_taken": payload.get("action_taken", "Manual intervention by user."),
        "status": "Executed by Human"
    }
    
    # We can either replace or append. Let's append so the verifier sees what the human did.
    proposals.append(human_evidence)
    
    cursor.execute("""
        UPDATE maps 
        SET execution_proposals = %s, status = 'PENDING_VERIFICATION'
        WHERE id = %s
    """, (json.dumps(proposals), map_id))
    
    conn.commit()
    conn.close()
    
    return {"message": "Evidence submitted successfully"}

@app.post("/api/maps/{map_id}/upload-evidence")
async def upload_evidence(map_id: int, file: UploadFile = File(...)):
    """Upload an image file as compliance evidence for a specific MAP."""
    # Validate file extension
    allowed_extensions = {".png", ".jpg", ".jpeg", ".webp"}
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Only image files are allowed ({', '.join(allowed_extensions)})"
        )
        
    # Save the file to data/evidence_uploads/
    filename = f"{map_id}_{os.path.basename(file.filename)}"
    file_path = os.path.join(UPLOAD_DIR, filename)
    
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to save evidence file: {exc}")
        
    relative_path = f"data/evidence_uploads/{filename}"
    
    # Update the database
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT execution_proposals FROM maps WHERE id = ?", (map_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="MAP not found")
        
    try:
        proposals = json.loads(row["execution_proposals"]) if row["execution_proposals"] else []
    except:
        proposals = []
        
    # Append the image evidence entry
    image_evidence = {
        "department": "Upload Agent",
        "reasoning": "User uploaded image evidence for compliance audit.",
        "sql_query": "",
        "action_taken": f"Uploaded evidence file: {file.filename}",
        "evidence_file_path": relative_path,
        "status": "Evidence File Uploaded"
    }
    proposals.append(image_evidence)
    
    cursor.execute("""
        UPDATE maps 
        SET execution_proposals = ?, status = 'PENDING_VERIFICATION'
        WHERE id = ?
    """, (json.dumps(proposals), map_id))
    
    conn.commit()
    conn.close()
    
    return {
        "message": "File uploaded and added to evidence successfully",
        "file_path": relative_path
    }

@app.get("/api/departments")
def get_departments():
    """Return the department registry."""
    if not os.path.exists(DEPT_REGISTRY_FILE):
        return {"departments": {}}
        
    with open(DEPT_REGISTRY_FILE, "r") as f:
        return json.load(f)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
