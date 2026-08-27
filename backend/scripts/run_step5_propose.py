import json
import os
import psycopg2
from psycopg2.extras import DictCursor
import os
from dotenv import load_dotenv
load_dotenv()
from typing import Dict, Any, List
from dotenv import load_dotenv
load_dotenv()

# Setup absolute paths
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BACKEND_DIR, "data")
DB_PATH = os.path.join(DATA_DIR, "pipeline_state.db")

# Import the planner (add backend to sys.path if running as script)
import sys
sys.path.append(BACKEND_DIR)

def main():
    print(f"Connecting to database {DB_PATH}...")
    if not os.path.exists(DB_PATH):
        print("Error: pipeline_state.db not found. Run Step 4 first.")
        return

    conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
    cursor = conn.cursor(cursor_factory=DictCursor)
    
    # Process all MAPs that are currently pending proposal
    cursor.execute("SELECT * FROM maps WHERE status = 'PENDING_PROPOSAL'")
    maps_rows = cursor.fetchall()

    if not maps_rows:
        print("No MAPs found with status PENDING_PROPOSAL.")
        return

    print(f"Found {len(maps_rows)} MAPs to process.")
    
    dept_to_maps = {}
    for row in maps_rows:
        map_id = row["id"]
        requirement = row["requirement"]
        departments = json.loads(row["assigned_departments"]) if row["assigned_departments"] else []
        
        map_item = {
            "map_id": map_id,
            "requirement": requirement,
            "verification_criteria": row["verification_criteria"],
            "due_date": row["due_date"]
        }
        
        for dept in departments:
            if dept not in dept_to_maps:
                dept_to_maps[dept] = []
            dept_to_maps[dept].append(map_item)
            
    print(f"Grouped into {len(dept_to_maps)} departments for batch processing.")
    
    map_proposals = {row["id"]: [] for row in maps_rows}
    
    # Import the updated planner
    from app.agents.execution_planner import generate_batch_execution_proposals
    
    for dept, maps_data in dept_to_maps.items():
        print(f"\n-> Agent generating proposals for {dept} ({len(maps_data)} MAPs)...")
        result = generate_batch_execution_proposals(maps_data, dept)
        
        proposals = result.get("proposal", [])
        if isinstance(proposals, list):
            for prop in proposals:
                m_id = prop.get("map_id")
                if m_id in map_proposals:
                    map_proposals[m_id].append({
                        "department": dept,
                        "status": "Pending Human Approval",
                        "proposal": prop
                    })
        else:
            print(f"Error: Agent did not return a list for department {dept}. Raw: {result.get('raw_output')}")
            
    # Update Database
    processed_count = 0
    for map_id, proposals in map_proposals.items():
        try:
            cursor.execute("""
                UPDATE maps 
                SET execution_proposals = %s, status = 'PENDING_HUMAN_APPROVAL'
                WHERE id = %s
            """, (json.dumps(proposals), map_id))
            processed_count += 1
        except Exception as e:
            print(f"Error saving proposals for MAP #{map_id}: {e}")

    conn.commit()
    conn.close()
    print(f"\nExecution proposals generated successfully for {processed_count} MAPs. They are now 'PENDING_HUMAN_APPROVAL'.")

if __name__ == "__main__":
    main()
