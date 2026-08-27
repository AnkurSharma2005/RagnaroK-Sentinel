import os
import sys
from dotenv import load_dotenv

# Ensure we can import from app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.services.ingest_service import build_vector_store

def main():
    load_dotenv()
    
    if not os.environ.get("GOOGLE_API_KEY"):
        print("ERROR: GOOGLE_API_KEY environment variable not set.")
        print("Please set it in your .env file.")
        sys.exit(1)
        
    print("Starting RAG Vector Store build process...")
    # By default, hold out 10 circulars for testing
    build_vector_store(held_out_count=10)

if __name__ == "__main__":
    main()
