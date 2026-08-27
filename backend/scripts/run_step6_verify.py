import json
import os
import psycopg2
from psycopg2.extras import DictCursor
import os
from dotenv import load_dotenv
load_dotenv()
import sys

# Setup absolute paths
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BACKEND_DIR, "data")
PIPELINE_DB = os.path.join(DATA_DIR, "pipeline_state.db")
DEPT_REGISTRY_FILE = os.path.join(DATA_DIR, "department_registry.json")

# Ensure app is in path
sys.path.append(BACKEND_DIR)

from app.agents.verifier_graph import verifier_graph
from dotenv import load_dotenv
load_dotenv()

def main():
    print(f"Connecting to database {PIPELINE_DB}...")
    if not os.path.exists(PIPELINE_DB):
        print("Error: pipeline_state.db not found. Run previous steps first.")
        return

    conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
    cursor = conn.cursor(cursor_factory=DictCursor)

    cursor.execute("SELECT * FROM maps WHERE status = 'PENDING_VERIFICATION'")
    maps_rows = cursor.fetchall()

    # Load department registry
    registry_data = {}
    if os.path.exists(DEPT_REGISTRY_FILE):
        with open(DEPT_REGISTRY_FILE, 'r') as f:
            registry_data = json.load(f)

    if not maps_rows:
        print("No MAPs found with status PENDING_VERIFICATION.")
        return

    print(f"Starting Multi-Agent Verification for {len(maps_rows)} MAPs...")
    
    processed_count = 0
    # Process 2 for demonstration speed
    for i, row in enumerate(maps_rows[:2]):
        map_id = row["id"]
        circular_id = row["circular_id"]
        req = row["requirement"]
        verification_criteria = row["verification_criteria"]
        assigned_departments = json.loads(row["assigned_departments"]) if row["assigned_departments"] else []
        proposals = json.loads(row["execution_proposals"]) if row["execution_proposals"] else []
        
        print(f"\n[{i+1}/{len(maps_rows[:2])}] Verifying MAP: '{req[:50]}...'")
        
        # Aggregate all action_taken (evidence) from departments into one string
        all_evidence = []
        for prop in proposals:
            if "action_taken" in prop:
                dept = prop.get("department", "Unknown Dept")
                all_evidence.append(f"[{dept} Evidence]: {prop['action_taken']}")
                
        combined_evidence = "\n".join(all_evidence)
        if not combined_evidence:
            combined_evidence = "No evidence submitted."
            
        print(f"  -> Combined Evidence Length: {len(combined_evidence)} chars")
        
        # Run the verifier graph
        initial_state = {
            "requirement": req,
            "verification_criteria": verification_criteria,
            "evidence": combined_evidence,
            "audits_completed": 0
        }
        
        print("  -> Running Regulatory and Operational Auditors in parallel...")
        # invoke the graph
        try:
            final_state = verifier_graph.invoke(initial_state)
            
            print(f"  -> [Regulatory Verdict]: {final_state.get('regulatory_verdict')}")
            print(f"  -> [Operational Verdict]: {final_state.get('operational_verdict')}")
            print(f"  -> [CCO Final Decision]: {final_state.get('final_verdict')}")
            
            # Save results to db
            verification_result = {
                "regulatory_verdict": final_state.get("regulatory_verdict"),
                "regulatory_rationale": final_state.get("regulatory_rationale"),
                "operational_verdict": final_state.get("operational_verdict"),
                "operational_rationale": final_state.get("operational_rationale"),
                "final_verdict": final_state.get("final_verdict"),
                "final_rationale": final_state.get("final_rationale")
            }
            final_status = final_state.get("final_verdict")
            
        except Exception as e:
            print(f"  [ERROR] Graph execution failed: {e}")
            verification_result = {"error": str(e)}
            final_status = "VERIFICATION_ERROR"
            
        # Update database
        try:
            cursor.execute("""
                UPDATE maps 
                SET verification_result = %s, status = %s
                WHERE id = %s
            """, (json.dumps(verification_result), final_status, map_id))
            conn.commit()
            processed_count += 1
        except Exception as e:
            print(f"Error saving to database: {e}")
            
        # Update department registry if verified pass
        if final_status == "VERIFIED_PASS":
            for dept in assigned_departments:
                if dept in registry_data.get("departments", {}):
                    task_info = {
                        "requirement": req,
                        "circular_id": circular_id,
                        "verified_at": "now" # In a real system, use timestamp
                    }
                    if "completed_tasks" not in registry_data["departments"][dept]:
                        registry_data["departments"][dept]["completed_tasks"] = []
                    registry_data["departments"][dept]["completed_tasks"].append(task_info)

    conn.close()


        
    if registry_data:
        print(f"Updating department registry with completed tasks at {DEPT_REGISTRY_FILE}...")
        with open(DEPT_REGISTRY_FILE, 'w') as f:
            json.dump(registry_data, f, indent=2)
        
    print(f"\nVerification complete for {processed_count} MAPs.")

if __name__ == "__main__":
    main()
