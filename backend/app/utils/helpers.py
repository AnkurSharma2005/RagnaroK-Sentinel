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

def calculate_fallback_due_date(circular_text: str, scraped_at_str: Optional[str] = None) -> str:
    """
    Finds the circular date in the text (e.g. 'January 1, 2026') or falls back
    to scraped_at date, then calculates the date exactly 6 months later,
    returning it in YYYY-MM-DD format.
    """
    from datetime import datetime, date
    import calendar
    
    # Try to find a date in the text
    # Standard RBI format: 'January 1, 2026' or 'August 18, 2024' or 'April 01, 2026'
    months = [
        "january", "february", "march", "april", "may", "june",
        "july", "august", "september", "october", "november", "december"
    ]
    months_pat = "|".join(months)
    
    # Pattern 1: January 1, 2525
    match = re.search(rf"\b({months_pat})\s+(\d{{1,2}}),\s+(\d{{4}})\b", circular_text, re.IGNORECASE)
    
    # Pattern 2: 1 January 2525
    if not match:
        match = re.search(rf"\b(\d{{1,2}})\s+({months_pat})\s+(\d{{4}})\b", circular_text, re.IGNORECASE)
        
    base_date = None
    if match:
        try:
            groups = match.groups()
            if groups[0].lower() in months:
                month_name, day_str, year_str = groups
            else:
                day_str, month_name, year_str = groups
                
            month_num = months.index(month_name.lower()) + 1
            day_num = int(day_str)
            year_num = int(year_str)
            base_date = date(year_num, month_num, day_num)
        except Exception:
            pass
            
    # Fallback to scraped_at
    if not base_date and scraped_at_str:
        try:
            # scraped_at format: '2026-06-12 17:05:37'
            base_date = datetime.strptime(scraped_at_str.split()[0], "%Y-%m-%d").date()
        except Exception:
            pass
            
    # Absolute fallback to today
    if not base_date:
        base_date = date.today()
        
    # Add exactly 6 months
    month = base_date.month - 1 + 6
    year = base_date.year + (month // 12)
    month = (month % 12) + 1
    
    # Clamp day to month range
    last_day = calendar.monthrange(year, month)[1]
    day = min(base_date.day, last_day)
    
    res_date = date(year, month, day)
    return res_date.strftime("%Y-%m-%d")

