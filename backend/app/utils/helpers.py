import re
from typing import Dict, Optional

def parse_ref_num(ref_num: str) -> Dict[str, Optional[str]]:
    """
    Parses an RBI reference number to extract department and year.
    Example: RBI/2025-2026/167DOR.CRE.REC.371/21.04.018/2025-26
    Returns: {"department": "DOR.CRE", "year": "2025-2026", "serial": "167"}
    """
    result = {
        "department": None,
        "year": None,
        "serial": None
    }
    
    if not ref_num:
        return result
        
    # Match pattern: RBI/{year}/{serial}{department}...
    # e.g. RBI/2025-2026/167DOR.CRE.REC.371
    match = re.search(r'RBI/(\d{4}-\d{4})?/(\d+)?([A-Z\.]+)', ref_num, re.IGNORECASE)
    
    if match:
        result["year"] = match.group(1)
        result["serial"] = match.group(2)
        # Clean up department string a bit (e.g., 'DOR.CRE.REC' -> 'DOR.CRE')
        dept_str = match.group(3)
        if dept_str:
            parts = [p for p in dept_str.split('.') if p and p != 'REC']
            if len(parts) >= 2:
                result["department"] = f"{parts[0]}.{parts[1]}"
            else:
                result["department"] = parts[0] if parts else None
                
    return result

def clean_circular_text(text: str) -> str:
    """
    Cleans raw RBI circular text by removing boilerplate headers/footers
    and normalizing whitespace.
    """
    if not text:
        return ""
        
    # Remove multiple newlines
    text = re.sub(r'\n{3,}', '\n\n', text)
    
    # Remove excessive spaces
    text = re.sub(r' {2,}', ' ', text)
    
    # Optional: We could remove known boilerplates here if they cause issues
    # e.g., "Reserve Bank of India", "All Scheduled Commercial Banks", etc.
    
    return text.strip()
