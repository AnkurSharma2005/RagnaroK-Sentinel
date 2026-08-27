import psycopg2
from psycopg2.extras import DictCursor
import os
from dotenv import load_dotenv
load_dotenv()
import os

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BACKEND_DIR, "data")
DB_PATH = os.path.join(DATA_DIR, "pipeline_state.db")

def init_db():
    os.makedirs(DATA_DIR, exist_ok=True)
    
    # If the file exists, we'll let sqlite3 connect to it (it will create if it doesn't exist)
    conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
    cursor = conn.cursor(cursor_factory=DictCursor)
    
    print(f"Initializing database at: {DB_PATH}")
    
    cursor.execute("DROP TABLE IF EXISTS maps CASCADE")
    cursor.execute("DROP TABLE IF EXISTS circulars CASCADE")
    
    # Table 1: circulars
    cursor.execute("""
        CREATE TABLE circulars (
            circular_id TEXT PRIMARY KEY,
            ref_num TEXT NOT NULL,
            date TEXT,
            url TEXT,
            status TEXT DEFAULT 'ACTIVE'
        )
    """)
    
    # Table 2: maps
    cursor.execute("""
        CREATE TABLE maps (
            id SERIAL PRIMARY KEY,
            circular_id TEXT,
            requirement TEXT NOT NULL,
            original_department TEXT,
            due_date TEXT,
            verification_criteria TEXT,
            assigned_departments TEXT,  -- JSON Array
            routing_reasoning TEXT,
            execution_proposals TEXT,   -- JSON Array of objects
            verification_result TEXT,   -- JSON Object
            status TEXT DEFAULT 'PENDING_ROUTING',
            FOREIGN KEY(circular_id) REFERENCES circulars(circular_id)
        )
    """)
    
    conn.commit()
    conn.close()
    
    print("Database initialized successfully with 'circulars' and 'maps' tables.")

if __name__ == "__main__":
    init_db()
