import psycopg2
from psycopg2.extras import DictCursor
import os
from dotenv import load_dotenv
load_dotenv()
from typing import List, Dict, Any
from langchain_core.documents import Document
from app.utils.helpers import parse_ref_num, clean_circular_text

DB_PATH = "data/rbi_cache.db"

def _get_connection():
    return psycopg2.connect(os.environ.get("DATABASE_URL"))

def load_rag_documents(held_out_count: int = 10, max_docs: int = None) -> List[Document]:
    """
    Loads all circulars from the SQLite cache EXCEPT the most recent `held_out_count`.
    These form the historical Knowledge Base for the RAG.
    If max_docs is provided, it limits the total number of historical circulars returned (useful for testing).
    """
    conn = _get_connection()
    cur = conn.cursor(cursor_factory=DictCursor)
    
    # Get total count
    cur.execute("SELECT COUNT(*) FROM circular_cache")
    total = cur.fetchone()[0]
    
    limit = max(0, total - held_out_count)
    if max_docs is not None:
        limit = min(limit, max_docs)
        
    # Fetch oldest `limit` rows
    cur.execute(
        "SELECT id, url, title, date, text_content FROM circular_cache ORDER BY scraped_at ASC LIMIT %s",
        (limit,)
    )
    rows = cur.fetchall()
    conn.close()
    
    documents = []
    for row in rows:
        text = clean_circular_text(row['text_content'])
        if not text:
            continue
            
        ref_num = row['title'] # In the scraper, title seems to hold the ref_num
        parsed_ref = parse_ref_num(ref_num)
        
        metadata = {
            "circular_id": row['id'],
            "url": row['url'],
            "ref_num": ref_num,
            "date": row['date'],
            "department": parsed_ref.get("department") or "UNKNOWN",
            "year": parsed_ref.get("year") or "UNKNOWN",
            "source": "rbi_scraper"
        }
        
        doc = Document(page_content=text, metadata=metadata)
        documents.append(doc)
        
    return documents

def get_held_out_circulars(limit: int = 10) -> List[Dict[str, Any]]:
    """
    Retrieves the most recent `limit` circulars to be used as test inputs.
    Returns them as a list of dictionaries.
    """
    conn = _get_connection()
    cur = conn.cursor(cursor_factory=DictCursor)
    
    # Fetch newest `limit` rows (DESC order)
    cur.execute(
        "SELECT id, url, title, date, text_content, scraped_at FROM circular_cache ORDER BY scraped_at DESC LIMIT %s",
        (limit,)
    )
    rows = cur.fetchall()
    conn.close()
    
    results = []
    for row in rows:
        results.append(dict(row))
        
    return results
