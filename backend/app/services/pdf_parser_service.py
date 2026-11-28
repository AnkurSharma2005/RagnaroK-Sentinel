import io
from typing import Dict, Any, List
from pypdf import PdfReader

def parse_pdf_from_bytes(file_bytes: bytes) -> Dict[str, Any]:
    """
    Extracts text page-by-page and parses metadata from PDF bytes.
    """
    stream = io.BytesIO(file_bytes)
    reader = PdfReader(stream, strict=False)
    
    pages: List[Dict[str, Any]] = []
    for page_num, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        pages.append({
            "page_number": page_num,
            "text": text
        })
        
    # Extract metadata
    raw_metadata = reader.metadata or {}
    metadata = {}
    for key, val in raw_metadata.items():
        # Strip leading slash if any (pypdf metadata keys often start with /)
        clean_key = key.lstrip('/')
        metadata[clean_key] = str(val) if val is not None else ""
        
    return {
        "total_pages": len(reader.pages),
        "pages": pages,
        "metadata": metadata
    }

def parse_pdf_from_path(file_path: str) -> Dict[str, Any]:
    """
    Extracts text page-by-page and parses metadata from a PDF file path.
    """
    with open(file_path, "rb") as f:
        return parse_pdf_from_bytes(f.read())
