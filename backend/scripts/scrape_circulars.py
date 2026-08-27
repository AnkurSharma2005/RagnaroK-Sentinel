import os
import sys
import json
import time
import psycopg2
from psycopg2.extras import DictCursor
import os
from dotenv import load_dotenv
load_dotenv()
import argparse
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright

CACHE_DB = os.path.join(os.path.dirname(__file__), "..", "data", "rbi_cache.db")
OUTPUT_JSON = os.path.join(os.path.dirname(__file__), "..", "data", "scraped_circulars.json")

def init_cache_db():
    os.makedirs(os.path.dirname(CACHE_DB), exist_ok=True)
    conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
    c = conn.cursor(cursor_factory=DictCursor)
    c.execute("""
        CREATE TABLE IF NOT EXISTS circular_cache (
            id TEXT PRIMARY KEY,
            url TEXT,
            title TEXT,
            date TEXT,
            text_content TEXT,
            scraped_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    conn.close()

def get_cached_circular(circular_id):
    conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
    c = conn.cursor(cursor_factory=DictCursor)
    c.execute("SELECT title, date, text_content FROM circular_cache WHERE id = %s", (circular_id,))
    row = c.fetchone()
    conn.close()
    if row:
        return {"title": row[0], "date": row[1], "text_content": row[2]}
    return None

def save_to_cache(circular_id, url, title, date, text_content):
    conn = psycopg2.connect(os.environ.get("DATABASE_URL"))
    c = conn.cursor(cursor_factory=DictCursor)
    c.execute("""
        INSERT INTO circular_cache (id, url, title, date, text_content)
        VALUES (%s, %s, %s, %s, %s)
        ON CONFLICT (id) DO UPDATE SET 
            url = EXCLUDED.url, 
            title = EXCLUDED.title, 
            date = EXCLUDED.date, 
            text_content = EXCLUDED.text_content
    """, (circular_id, url, title, date, text_content))
    conn.commit()
    conn.close()

def scrape_detail_page(page, url):
    print(f"Scraping detail page: {url}")
    page.goto(url, wait_until="load", timeout=30000)
    page.wait_for_load_state("networkidle")
    time.sleep(0.5)
    
    html = page.content()
    soup = BeautifulSoup(html, "html.parser")
    
    # Try to find the main table containing the circular text
    # RBI pages typically put the circular in Table 2 or a table-borderless element
    main_table = soup.find('table', class_='table-borderless') or soup.find('table', id='example')
    if not main_table:
        # Fallback to the third table or largest table
        tables = soup.find_all('table')
        if len(tables) > 2:
            main_table = tables[2]
        elif tables:
            main_table = max(tables, key=lambda t: len(t.get_text()))
            
    if main_table:
        text_content = main_table.get_text()
    else:
        text_content = soup.get_text()
        
    # Clean up text
    lines = [line.strip() for line in text_content.split("\n")]
    clean_text = "\n".join([line for line in lines if line])
    
    return clean_text

def main():
    parser = argparse.ArgumentParser(description="Scrape RBI Circulars for 2026")
    parser.add_argument("--limit", type=int, default=None, help="Limit number of detail pages to scrape")
    parser.add_argument("--no-cache", action="store_true", help="Force re-scraping of detail pages")
    parser.add_argument("--dry-run", action="store_true", help="Only fetch metadata and list URLs without scraping detail pages")
    args = parser.parse_args()

    init_cache_db()

    print("Launching Playwright...")
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        )
        page = context.new_page()
        
        # 1. Visit RBI landing page to acquire cookies
        print("Visiting RBI home page for cookies...")
        page.goto("https://www.rbi.org.in/", wait_until="networkidle", timeout=30000)
        
        # 2. Go to circulars index page
        index_url = "https://www.rbi.org.in/scripts/BS_CircularIndexDisplay.aspx"
        print(f"Loading Index page: {index_url}")
        page.goto(index_url, wait_until="networkidle", timeout=30000)
        
        # 3. Call GetYearMonth('2026', '0') for 2026 All Months
        print("Executing postback for 2026 All Months...")
        with page.expect_navigation(wait_until="load", timeout=30000):
            page.evaluate("GetYearMonth('2026', '0')")
            
        page.wait_for_load_state("networkidle")
        time.sleep(2)
        
        # 4. Parse index page to get list of circular links
        content = page.content()
        soup = BeautifulSoup(content, "html.parser")
        
        index_links = []
        for a in soup.find_all("a", href=True):
            href = a["href"]
            if "BS_CircularIndexDisplay.aspx%sId=" in href:
                # Get the link text (e.g. RBI/2026-2027/113...)
                ref_num = a.get_text().strip()
                # Parse date from adjacent table cells if possible, or just the link text
                # Typically the structure is <tr><td>Date</td><td><a href=...>Ref No / Title</a></td></tr>
                row = a.find_parent("tr")
                date_str = ""
                if row:
                    cells = row.find_all("td")
                    if len(cells) > 0:
                        date_str = cells[0].get_text().strip()
                
                # Full link
                full_url = href
                if not href.startswith("http"):
                    full_url = f"https://www.rbi.org.in/scripts/{href}"
                
                # Extract the circular ID
                import urllib.parse
                parsed_url = urllib.parse.urlparse(full_url)
                params = urllib.parse.parse_qs(parsed_url.query)
                circ_id = params.get("Id", [None])[0]
                
                if circ_id:
                    index_links.append({
                        "id": circ_id,
                        "url": full_url,
                        "ref_num": ref_num,
                        "date": date_str
                    })
                    
        print(f"Found {len(index_links)} circular index records on page.")
        
        # Sort chronologically by date if possible, or keep the order
        # The page returns latest first. Let's reverse them to process oldest first (chronological order)
        index_links.reverse()
        
        # Exclude the latest 10 circulars for testing
        if len(index_links) > 10:
            excluded_links = index_links[-10:]
            index_links = index_links[:-10]
            print(f"Excluding the latest 10 circulars from scraping (reserved for testing):")
            for item in excluded_links:
                print(f"  - Excluded: ID {item['id']}, Ref {item['ref_num']}")

        if args.dry_run:
            metadata_file = os.path.join(os.path.dirname(OUTPUT_JSON), "scraped_metadata.json")
            os.makedirs(os.path.dirname(metadata_file), exist_ok=True)
            with open(metadata_file, "w", encoding="utf-8") as f:
                json.dump(index_links, f, indent=2)
            print(f"[DRY-RUN] Successfully fetched metadata for {len(index_links)} circulars.")
            print(f"[DRY-RUN] Written metadata to: {metadata_file}")
            print("[DRY-RUN] Sample records:")
            for item in index_links[:3]:
                print(f"  - Date: {item['date']}, ID: {item['id']}, Ref: {item['ref_num']}, URL: {item['url']}")
            print("  ...")
            for item in index_links[-3:]:
                print(f"  - Date: {item['date']}, ID: {item['id']}, Ref: {item['ref_num']}, URL: {item['url']}")
            browser.close()
            return

        results = []
        count = 0
        
        for record in index_links:
            circ_id = record["id"]
            
            # Check cache
            cached = None if args.no_cache else get_cached_circular(circ_id)
            
            if cached:
                print(f"[{circ_id}] Loaded from cache.")
                record["title"] = cached["title"]
                record["text_content"] = cached["text_content"]
                if cached["date"]:
                    record["date"] = cached["date"]
            else:
                # Scrape detail page
                try:
                    text_content = scrape_detail_page(page, record["url"])
                    # Parse title from the text content (usually first line)
                    title = record["ref_num"]
                    lines = [l for l in text_content.split("\n") if l]
                    if lines:
                        # Find line after reference number or title containing "Directions" or similar
                        for l in lines[:5]:
                            if len(l) > 20 and not l.startswith("RBI/"):
                                title = l
                                break
                    
                    record["title"] = title
                    record["text_content"] = text_content
                    
                    # Save to cache
                    save_to_cache(circ_id, record["url"], title, record["date"], text_content)
                    print(f"[{circ_id}] Scraped and cached successfully.")
                    
                    # Rate limit sleep
                    time.sleep(1.0)
                except Exception as e:
                    print(f"Error scraping {circ_id}: {e}")
                    record["title"] = record["ref_num"]
                    record["text_content"] = ""
            
            results.append(record)
            count += 1
            if args.limit and count >= args.limit:
                print(f"Reached limit of {args.limit} records.")
                break
                
        # Save output to JSON file
        os.makedirs(os.path.dirname(OUTPUT_JSON), exist_ok=True)
        with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
            json.dump(results, f, indent=2)
            
        print(f"Successfully wrote {len(results)} circulars to {OUTPUT_JSON}")
        browser.close()

if __name__ == "__main__":
    main()
