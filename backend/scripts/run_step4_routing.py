import os
import sys
import psycopg2
from psycopg2.extras import DictCursor
import os
from dotenv import load_dotenv
load_dotenv()
import json
from dotenv import load_dotenv

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.agents.router_graph import build_router_graph

def main():
    load_dotenv()
    
    if not os.environ.get("GROQ_API_KEY"):
        print("ERROR: GROQ_API_KEY environment variable not set.")
        sys.exit(1)
        
    db_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "pipeline_state.db")
    if not os.path.exists(db_path):
        print(f"Database not found at {db_path}. Please run trigger script first.")
        sys.exit(1)
        
    conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
    cursor = conn.cursor(cursor_factory=DictCursor)
    
    cursor.execute("SELECT * FROM maps WHERE status = 'PENDING_ROUTING'")
    maps_rows = cursor.fetchall()
    
    if not maps_rows:
        print("No MAPs found with status PENDING_ROUTING.")
        sys.exit(0)
        
    print(f"Loaded {len(maps_rows)} MAPs for routing.\n")
    
    # Initialize the graph
    print("Building LangGraph router...")
    graph = build_router_graph()
    
    maps_data = []
    for row in maps_rows:
        maps_data.append({
            "map_id": row["id"],
            "requirement": row["requirement"],
            "department": row["original_department"],
            "due_date": row["due_date"],
            "verification_criteria": row["verification_criteria"]
        })
        
    print(f"Routing {len(maps_data)} MAPs in a single batch...")
    
    initial_state = {
        "maps_data": maps_data,
        "evaluations": [],
        "final_assignments": []
    }
    
    try:
        result = graph.invoke(initial_state)
        
        print("\n🗣️  Agent Debate Summary:")
        for eval_data in result.get("evaluations", []):
            m_id = eval_data.get("map_id")
            score = eval_data.get("score", 0)
            dept = eval_data.get("department", "Unknown")
            justification = eval_data.get("justification", "")
            
            indicator = "🔥" if score >= 8 else "✅" if score >= 5 else "❌"
            print(f"  [MAP {m_id}] [{indicator} {dept}] Score: {score}/10 -> {justification}")
            
        print("\n👨‍⚖️ Coordinator Final Decisions:")
        final_assignments = result.get("final_assignments", [])
        for final in final_assignments:
            m_id = final.get("map_id")
            assigned = final.get("assigned_departments", [])
            reasoning = final.get("reasoning", "")
            
            print(f"  [MAP {m_id}] Assigned To: {', '.join(assigned)}")
            print(f"    Reasoning: {reasoning}")
            
            # Update Database
            cursor.execute("""
                UPDATE maps 
                SET assigned_departments = %s, routing_reasoning = %s, status = 'PENDING_PROPOSAL'
                WHERE id = %s
            """, (json.dumps(assigned), reasoning, m_id))
            
        conn.commit()
        print(f"\n✅ Successfully routed {len(final_assignments)} MAPs and updated database.")
        
    except Exception as e:
        print(f"Error during batch routing: {e}")
            
    conn.close()
    print("\n" + "="*80)
    print("Ready for Step 5 (Department Execution).")

if __name__ == "__main__":
    main()
