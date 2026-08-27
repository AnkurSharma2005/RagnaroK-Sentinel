import json
import os
import psycopg2
from psycopg2.extras import DictCursor
import os
from dotenv import load_dotenv
load_dotenv()
from datetime import datetime
from typing import Dict, Any, List

# Setup absolute paths
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BACKEND_DIR, "data")
DB_PATH = os.path.join(DATA_DIR, "dummy_bank.db")
PIPELINE_DB = os.path.join(DATA_DIR, "pipeline_state.db")

def execute_sql(queries: List[str]) -> bool:
    """Executes a list of SQL queries on the dummy bank database."""
    if not queries:
        return True
    
    conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
    cursor = conn.cursor(cursor_factory=DictCursor)
    try:
        for q in queries:
            cursor.execute(q)
        conn.commit()
        return True
    except Exception as e:
        print(f"  [ERROR] Database execution failed: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()

def record_compliance(circular_id: str, ref_num: str, department: str, action: str, status: str = "COMPLIANT"):
    """Records the action taken into the compliance_records table."""
    conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
    cursor = conn.cursor(cursor_factory=DictCursor)
    try:
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        cursor.execute("""
            INSERT INTO compliance_records (circular_id, ref_num, department_assigned, action_taken, status, verified_at)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (circular_id, ref_num, department, action, status, timestamp))
        conn.commit()
    except Exception as e:
        print(f"  [ERROR] Failed to record compliance: {e}")
    finally:
        conn.close()

def main():
    print(f"Connecting to database {PIPELINE_DB}...")
    if not os.path.exists(PIPELINE_DB):
        print("Error: pipeline_state.db not found. Run previous steps first.")
        return

    conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
    cursor = conn.cursor(cursor_factory=DictCursor)

    cursor.execute("SELECT * FROM maps WHERE status = 'PENDING_HUMAN_APPROVAL'")
    maps_rows = cursor.fetchall()
    
    if not maps_rows:
        print("No MAPs found with status PENDING_HUMAN_APPROVAL.")
        return

    print(f"Simulating Human Approval for {len(maps_rows)} MAPs...")
    
    processed_count = 0
    for i, row in enumerate(maps_rows):
        map_id = row["id"]
        circular_id = row["circular_id"]
        requirement = row["requirement"]
        proposals = json.loads(row["execution_proposals"]) if row["execution_proposals"] else []
        
        # Also get ref_num from circulars
        cursor.execute("SELECT ref_num FROM circulars WHERE circular_id = %s", (circular_id,))
        circ_row = cursor.fetchone()
        ref_num = circ_row["ref_num"] if circ_row else "UNKNOWN"
        
        print(f"\n[{i+1}/{len(maps_rows)}] MAP: '{requirement[:50]}...'")
        
        for prop in proposals:
            dept = prop.get("department")
            print(f"  -> Reviewing proposal from {dept} Agent")
            
            status = prop.get("status")
            if status != "Pending Human Approval":
                print(f"     Status is '{status}', skipping.")
                continue
                
            proposal_data = prop.get("proposal", {})
            if not proposal_data:
                print("     No proposal data found, skipping.")
                prop["status"] = "Failed (No data)"
                continue
                
            sql_queries = proposal_data.get("proposed_sql", [])
            manual_steps = proposal_data.get("manual_steps", [])
            rationale = proposal_data.get("rationale", "")
            
            # Simulate human clicking "Approve"
            print(f"     [HUMAN] Approving proposal. Rationale: {rationale[:50]}...")
            
            # 1. Execute SQL if present
            success = execute_sql(sql_queries)
            
            if success:
                # 2. Record to compliance_records
                action_taken = f"Executed {len(sql_queries)} SQL queries. "
                if manual_steps:
                    action_taken += f"Manual Steps acknowledged: {'; '.join(manual_steps)}"
                
                record_compliance(circular_id, ref_num, dept, action_taken)
                
                # 3. Update status to Pending Verification
                prop["status"] = "Pending Verification"
                prop["action_taken"] = action_taken
                print("     [SUCCESS] Executed and logged to database.")
            else:
                prop["status"] = "Execution Failed"
                print("     [FAILED] SQL Execution failed.")
                
        # Update database with executed proposals
        try:
            cursor.execute("""
                UPDATE maps 
                SET execution_proposals = %s, status = 'PENDING_VERIFICATION'
                WHERE id = %s
            """, (json.dumps(proposals), map_id))
            conn.commit()
            processed_count += 1
        except Exception as e:
            print(f"Error saving to database: {e}")

    conn.close()
    print(f"\nApproval simulation complete for {processed_count} MAPs. All tasks are now 'PENDING_VERIFICATION'.")

if __name__ == "__main__":
    main()
