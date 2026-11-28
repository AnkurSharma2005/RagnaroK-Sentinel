import os
import json
import sqlite3

def split_maps():
    backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    db_path = os.path.join(backend_dir, "data", "pipeline_state.db")
    
    if not os.path.exists(db_path):
        print(f"Error: Database not found at {db_path}")
        return
        
    print(f"Connecting to database at {db_path}...")
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM maps")
    rows = cursor.fetchall()
    
    split_count = 0
    new_rows_count = 0
    
    for row in rows:
        map_id = row["id"]
        req = row["requirement"]
        assigned_depts_raw = row["assigned_departments"]
        proposals_raw = row["execution_proposals"]
        
        try:
            assigned_depts = json.loads(assigned_depts_raw) if assigned_depts_raw else []
        except Exception:
            assigned_depts = []
            
        if not isinstance(assigned_depts, list):
            continue
            
        if len(assigned_depts) >= 2:
            print(f"\nSplitting MAP #{map_id} ({len(assigned_depts)} departments): '{req[:60]}...'")
            print(f"  Departments: {assigned_depts}")
            
            try:
                proposals = json.loads(proposals_raw) if proposals_raw else []
            except Exception:
                proposals = []
                
            if not isinstance(proposals, list):
                proposals = []
                
            # Split the proposals by department
            def get_proposals_for_dept(dept_name):
                filtered = []
                for prop in proposals:
                    p_dept = prop.get("department") or prop.get("proposal", {}).get("department")
                    if p_dept and p_dept.strip().lower() == dept_name.strip().lower():
                        filtered.append(prop)
                return filtered
                
            # Update the original row with the first department
            first_dept = assigned_depts[0]
            first_proposals = get_proposals_for_dept(first_dept)
            
            cursor.execute("""
                UPDATE maps 
                SET assigned_departments = ?, execution_proposals = ?
                WHERE id = ?
            """, (json.dumps([first_dept]), json.dumps(first_proposals), map_id))
            split_count += 1
            print(f"  -> Updated MAP #{map_id} to be assigned to ['{first_dept}'] (Proposals: {len(first_proposals)})")
            
            # Replicate the remaining departments as new rows
            for dept in assigned_depts[1:]:
                dept_proposals = get_proposals_for_dept(dept)
                
                cursor.execute("""
                    INSERT INTO maps (
                        circular_id, requirement, original_department, due_date, 
                        verification_criteria, assigned_departments, routing_reasoning, 
                        execution_proposals, verification_result, status
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    row["circular_id"],
                    row["requirement"],
                    row["original_department"],
                    row["due_date"],
                    row["verification_criteria"],
                    json.dumps([dept]),
                    row["routing_reasoning"],
                    json.dumps(dept_proposals),
                    row["verification_result"],
                    row["status"]
                ))
                new_rows_count += 1
                new_id = cursor.lastrowid
                print(f"  -> Created new MAP #{new_id} assigned to ['{dept}'] (Proposals: {len(dept_proposals)})")
                
    conn.commit()
    conn.close()
    
    print(f"\nDone! Split {split_count} multi-department maps, adding {new_rows_count} new rows.")

if __name__ == "__main__":
    split_maps()
