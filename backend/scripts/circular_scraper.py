import asyncio
import logging
import os
import re
from urllib.parse import urljoin
from abc import ABC, abstractmethod
from typing import List, Dict, Any
from datetime import datetime
from playwright.async_api import async_playwright, Page, BrowserContext

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class RegulatoryScraper(ABC):
    """Base class for all regulatory authority scrapers."""
    
    def __init__(self, target_year: int, target_month: int, headless: bool = True, timeout: int = 60000, download_dir: str = "downloads"):
        self.target_year = target_year
        self.target_month = target_month
        self.headless = headless
        self.timeout = timeout
        self.download_dir = download_dir
        os.makedirs(self.download_dir, exist_ok=True)

    @abstractmethod
    async def scrape(self) -> List[Dict[str, Any]]:
        pass

    async def _download_pdf(self, context: BrowserContext, url: str, filename: str):
        """Helper to download a PDF from a direct URL."""
        filepath = os.path.join(self.download_dir, filename)
        logger.info(f"Downloading PDF: {url} -> {filepath}")
        try:
            response = await context.request.get(url)
            data = await response.body()
            with open(filepath, "wb") as f:
                f.write(data)
            return filepath
        except Exception as e:
            logger.error(f"Failed to download {url}: {e}")
            return None

    def _is_target_date(self, date_str: str, date_format: str) -> bool:
        """Helper to verify if a parsed date matches the target year and month."""
        try:
            parsed_date = datetime.strptime(date_str.strip(), date_format)
            return parsed_date.year == self.target_year and parsed_date.month == self.target_month
        except ValueError:
            logger.warning(f"Failed to parse date: {date_str} with format {date_format}")
            return False

class SEBIScraper(RegulatoryScraper):
    """Scraper logic for Securities and Exchange Board of India (SEBI)."""
    
    BASE_URL = "https://www.sebi.gov.in/sebiweb/home/HomeAction.do?doListing=yes&sid=1&ssid=7&smid=0"

    async def scrape(self) -> List[Dict[str, Any]]:
        results = []
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=self.headless)
            context = await browser.new_context(user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
            page = await context.new_page()
            page.set_default_timeout(self.timeout)
            
            logger.info(f"Navigating to SEBI Circulars page...")
            await page.goto(self.BASE_URL, wait_until="domcontentloaded")
            
            # NOTE: SEBI usually organizes its data in a table within standard class names
            # You might need to adapt the selectors if the website structure changes.
            try:
                # Wait for the table rows to load
                await page.wait_for_selector("table.table-striped tbody tr", state="visible")
                rows = await page.locator("table.table-striped tbody tr").all()
                
                for row in rows:
                    cols = await row.locator("td").all()
                    if len(cols) >= 2:
                        date_str = await cols[0].inner_text()
                        title_element = cols[1].locator("a").first
                        
                        if await title_element.count() > 0:
                            title = await title_element.inner_text()
                            link = await title_element.get_attribute("href")
                            
                            # SEBI typically uses DD MMM YYYY or MMM DD, YYYY
                            # Example parsing logic: assuming "MMM dd, yyyy"
                            if self._is_sebi_target_date(date_str):
                                full_link = link if link.startswith("http") else f"https://www.sebi.gov.in{link}"
                                results.append({
                                    "source": "SEBI",
                                    "date": date_str.strip(),
                                    "title": title.strip(),
                                    "link": full_link
                                })
                
                # Download files
                for item in results:
                    await self._extract_and_download_sebi_pdf(context, page, item)

            except Exception as e:
                logger.error(f"Error scraping SEBI: {e}")
            finally:
                await browser.close()
                
        return results

    async def _extract_and_download_sebi_pdf(self, context, page, item):
        try:
            await page.goto(item['link'], wait_until="domcontentloaded")
            # SEBI often has an iframe with the PDF or a direct .pdf link
            pdf_url = None
            iframe = page.locator("iframe[src*='.pdf']").first
            if await iframe.count() > 0:
                pdf_url = await iframe.get_attribute("src")
            else:
                a_tag = page.locator("a[href*='.pdf']").first
                if await a_tag.count() > 0:
                    pdf_url = await a_tag.get_attribute("href")
            
            if pdf_url:
                pdf_url = urljoin(item['link'], pdf_url)
                safe_title = re.sub(r'[\\/*?:"<>|]', "", item['title'][:50])
                filename = f"SEBI_{item['date']}_{safe_title}.pdf"
                downloaded_path = await self._download_pdf(context, pdf_url, filename)
                item['local_path'] = downloaded_path
            else:
                logger.warning(f"No PDF found for SEBI circular: {item['link']}")
        except Exception as e:
            logger.error(f"Error extracting PDF from {item['link']}: {e}")

    def _is_sebi_target_date(self, date_str: str) -> bool:
        """Custom date validator for SEBI formats (e.g., '12 Jun 2026' or 'Jun 12, 2026')."""
        try:
            # Adjust the format based on actual SEBI payload standard "MMM dd, YYYY"
            parsed_date = datetime.strptime(date_str.replace(",", "").strip(), "%b %d %Y")
            return parsed_date.year == self.target_year and parsed_date.month == self.target_month
        except ValueError:
            return False

class RBIScraper(RegulatoryScraper):
    """Scraper logic for Reserve Bank of India (RBI)."""
    
    BASE_URL = "https://www.rbi.org.in/scripts/BS_CircularIndexDisplay.aspx"

    async def scrape(self) -> List[Dict[str, Any]]:
        results = []
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=self.headless)
            context = await browser.new_context(user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
            page = await context.new_page()
            page.set_default_timeout(self.timeout)
            
            logger.info(f"Navigating to RBI Circulars page...")
            await page.goto(self.BASE_URL, wait_until="domcontentloaded")
            
            try:
                # RBI handles filtering dynamically via ASP.NET postbacks or specific year/month IDs.
                # This assumes selecting the specific Year and Month by clicking the accordion/link.
                
                # 1. Select the Target Year
                year_locator = page.locator(f"a:has-text('{self.target_year}')").first
                if await year_locator.is_visible():
                    await year_locator.click()
                    await page.wait_for_timeout(2000) # Wait for UI to expand or reload
                
                # 2. Select the Target Month
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                target_month_name = month_names[self.target_month - 1]
                
                month_locator = page.locator(f"a:has-text('{target_month_name}')").first
                if await month_locator.is_visible():
                    await month_locator.click()
                    await page.wait_for_timeout(2000) # Wait for table update
                
                # 3. Extract items from the circular table
                # Usually RBI lists items as links inside a table element class like 'tablebg'
                links = await page.locator("table.tablebg tr a.link2").all()
                
                for link_element in links:
                    title = await link_element.inner_text()
                    href = await link_element.get_attribute("href")
                    
                    # RBI doesn't always have a strict date column in the same row easily extractable
                    # but since we strictly filtered by clicking Year -> Month, we add them to the list.
                    full_link = href if href.startswith("http") else f"https://www.rbi.org.in/scripts/{href}"
                    results.append({
                        "source": "RBI",
                        "date": f"{self.target_year}-{self.target_month:02d}", # Approximate or extract inline date
                        "title": title.strip(),
                        "link": full_link
                    })
                
                # Download files
                for item in results:
                    await self._extract_and_download_rbi_pdf(context, page, item)
                    
            except Exception as e:
                logger.error(f"Error scraping RBI: {e}")
            finally:
                await browser.close()
                
        return results

    async def _extract_and_download_rbi_pdf(self, context, page, item):
        try:
            if item['link'].endswith('.pdf'):
                pdf_url = item['link']
            else:
                await page.goto(item['link'], wait_until="domcontentloaded")
                pdf_url = None
                # RBI might mention 'PDF' in buttons or links
                a_tag = page.locator("a[href*='.PDF'], a[href*='.pdf']").first
                if await a_tag.count() > 0:
                    pdf_url = await a_tag.get_attribute("href")
            
            if pdf_url:
                pdf_url = urljoin(item['link'], pdf_url)
                safe_title = re.sub(r'[\\/*?:"<>|]', "", item['title'][:50])
                filename = f"RBI_{item['date']}_{safe_title}.pdf"
                downloaded_path = await self._download_pdf(context, pdf_url, filename)
                item['local_path'] = downloaded_path
            else:
                logger.warning(f"No PDF found for RBI circular: {item['link']}")
        except Exception as e:
            logger.error(f"Error extracting PDF from {item['link']}: {e}")

async def main():
    # Target condition: June 2026
    TARGET_YEAR = 2026
    TARGET_MONTH = 6
    HEADLESS_MODE = False # Change to False if you want to see it run visually
    
    logger.info(f"Starting scraping job for {TARGET_YEAR}-{TARGET_MONTH:02d}")
    
    sebi_scraper = SEBIScraper(target_year=TARGET_YEAR, target_month=TARGET_MONTH, headless=HEADLESS_MODE)
    rbi_scraper = RBIScraper(target_year=TARGET_YEAR, target_month=TARGET_MONTH, headless=HEADLESS_MODE)
    
    # Run scrapers concurrently
    sebi_results, rbi_results = await asyncio.gather(
        sebi_scraper.scrape(),
        rbi_scraper.scrape()
    )
    
    logger.info(f"Found {len(sebi_results)} circulars from SEBI.")
    logger.info(f"Found {len(rbi_results)} circulars from RBI.")
    
    all_circulars = sebi_results + rbi_results
    
    # Do whatever you want with the scraped data (e.g. save to DB, print, etc.)
    for circ in all_circulars:
        local_msg = f" (Saved to: {circ.get('local_path')})" if circ.get('local_path') else " (No PDF downloaded)"
        print(f"[{circ['source']}] {circ['date']} - {circ['title'][:60]}... -> {circ['link']}{local_msg}")

if __name__ == "__main__":
    asyncio.run(main())
