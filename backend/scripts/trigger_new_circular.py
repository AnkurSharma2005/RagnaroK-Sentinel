import os
import sys
import random
import json
import psycopg2
from psycopg2.extras import DictCursor
import os
from dotenv import load_dotenv
load_dotenv()
from dotenv import load_dotenv

# Ensure we can import from app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.services.storage_service import get_held_out_circulars
from app.services.ingest_service import get_retriever
from app.services.map_generator import generate_maps_from_circular

def main():
    load_dotenv()
    
    if not os.environ.get("GROQ_API_KEY"):
        print("ERROR: GROQ_API_KEY environment variable not set.")
        print("Please set it in your .env file to generate MAPs.")
        sys.exit(1)
        
    print("Fetching held-out circulars from the database...")
    # Fetch the 10 most recent circulars that were NOT put into the RAG
    held_out_circulars = get_held_out_circulars(limit=10)
    
    if not held_out_circulars:
        print("No held-out circulars found. Make sure the database is populated.")
        sys.exit(1)
        
    # Simulate picking one "newly published" circular
    new_circular = random.choice(held_out_circulars)
    
    print("\n" + "="*60)
    print("🚨 NEW REGULATORY CIRCULAR DETECTED 🚨")
    print("="*60)
    print(f"Date: {new_circular.get('date')}")
    print(f"Ref Num: {new_circular.get('title')}")
    print(f"URL: {new_circular.get('url')}")
    print("-" * 60)
    
    # Print a snippet of the text
    text_content = new_circular.get('text_content', '')
    snippet = text_content[:500] + "..." if len(text_content) > 500 else text_content
    print(f"Content Snippet:\n{snippet}\n")
    print("="*60)
    
    print("\n[Step 3: MAP Generation] Querying RAG for context...")
    try:
        retriever = get_retriever(k=3)
        # Search the vector store using the beginning of the circular as a query to find related past rules
        query = text_content[:1000]
        context_docs = retriever.invoke(query)
        context = "\n\n".join([doc.page_content for doc in context_docs])
        print(f"Retrieved {len(context_docs)} relevant context chunks from past circulars.")
    except Exception as e:
        print(f"Warning: Could not retrieve context from RAG (is the vector store built?). Error: {e}")
        context = ""

    print("\nExtracting Measurable Action Points (MAPs) using Groq (Llama-3.3-70b)...")
    try:
        maps = generate_maps_from_circular(text_content, context)
        
        print("\n✅ Extracted MAPs:")
        maps_dict_list = []
        for i, map_obj in enumerate(maps, 1):
            print(f"\n  MAP #{i}:")
            print(f"  - Requirement: {map_obj.requirement}")
            print(f"  - Department: {map_obj.department}")
            print(f"  - Due Date: {map_obj.due_date}")
            print(f"  - Verification: {map_obj.verification_criteria}")
            maps_dict_list.append(map_obj.dict())
            
        # Add the maps to the payload
        new_circular["maps"] = maps_dict_list
        
    except Exception as e:
        print(f"Error generating MAPs: {e}")
        sys.exit(1)
        
    # Save the trigger data to the SQLite database so Step 4 can easily pick it up
    db_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "pipeline_state.db")
    
    try:
        conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
        cursor = conn.cursor(cursor_factory=DictCursor)
        
        circular_id = str(new_circular.get("id", random.randint(10000, 99999)))
        ref_num = new_circular.get("title", "Unknown")
        date = new_circular.get("date", "")
        url = new_circular.get("url", "")
        
        cursor.execute("""
            INSERT INTO circulars (circular_id, ref_num, date, url, status)
            VALUES (%s, %s, %s, %s, 'PENDING_ROUTING')
            ON CONFLICT (circular_id) DO UPDATE SET 
                ref_num = EXCLUDED.ref_num, 
                date = EXCLUDED.date, 
                url = EXCLUDED.url, 
                status = EXCLUDED.status
        """, (circular_id, ref_num, date, url))
        
        for map_obj in maps:
            cursor.execute("""
                INSERT INTO maps (circular_id, requirement, original_department, due_date, verification_criteria, status)
                VALUES (%s, %s, %s, %s, %s, 'PENDING_ROUTING')
            """, (circular_id, map_obj.requirement, map_obj.department, map_obj.due_date, map_obj.verification_criteria))
            
        conn.commit()
        print(f"\nSaved {len(maps)} MAPs to pipeline database ({db_path}) for Step 4.")
    except Exception as e:
        print(f"Error saving to database: {e}")
    finally:
        if 'conn' in locals():
            conn.close()

if __name__ == "__main__":
    main()
