"""Web Crawler Module - Native Python Implementation"""

import aiohttp
import asyncio
from bs4 import BeautifulSoup
from typing import List, Set, Callable, Optional
from urllib.parse import urljoin, urlparse
import re

class WebCrawler:
    def __init__(self, max_depth: int = 2, max_urls: int = 100, max_concurrent: int = 10):
        self.max_depth = max_depth
        self.max_urls = max_urls
        self.max_concurrent = max_concurrent
        self.visited_urls = set()
        self.discovered_urls = set()
        self.user_agent = 'ReconHub/1.0'
        
    def is_valid_url(self, url: str, base_domain: str) -> bool:
        """Check if URL is valid and belongs to same domain"""
        try:
            parsed = urlparse(url)
            # Must have scheme and netloc
            if not parsed.scheme or not parsed.netloc:
                return False
            # Must be same domain
            if base_domain not in parsed.netloc:
                return False
            # Skip common non-content files
            skip_extensions = ['.jpg', '.jpeg', '.png', '.gif', '.svg', '.css', '.js', '.ico', 
                              '.pdf', '.zip', '.tar', '.gz', '.mp4', '.mp3', '.avi']
            if any(parsed.path.lower().endswith(ext) for ext in skip_extensions):
                return False
            return True
        except:
            return False
    
    async def extract_urls(self, html: str, base_url: str) -> Set[str]:
        """Extract URLs from HTML"""
        urls = set()
        
        try:
            soup = BeautifulSoup(html, 'html.parser')
            
            # Extract from <a> tags
            for link in soup.find_all('a', href=True):
                url = urljoin(base_url, link['href'])
                urls.add(url)
            
            # Extract from <script> tags
            for script in soup.find_all('script', src=True):
                url = urljoin(base_url, script['src'])
                urls.add(url)
            
            # Extract from <form> actions
            for form in soup.find_all('form', action=True):
                url = urljoin(base_url, form['action'])
                urls.add(url)
            
            # Extract from JavaScript (basic pattern matching)
            for script in soup.find_all('script'):
                if script.string:
                    # Look for API endpoints
                    api_patterns = re.findall(r'["\'](/api/[^"\']+)["\']', script.string)
                    for pattern in api_patterns:
                        url = urljoin(base_url, pattern)
                        urls.add(url)
        
        except Exception:
            pass
        
        return urls
    
    async def crawl_url(self, url: str, base_domain: str, session: aiohttp.ClientSession, depth: int = 0) -> Set[str]:
        """Crawl a single URL"""
        if depth > self.max_depth:
            return set()
        
        if url in self.visited_urls:
            return set()
        
        if len(self.discovered_urls) >= self.max_urls:
            return set()
        
        self.visited_urls.add(url)
        found_urls = set()
        
        try:
            async with session.get(url, timeout=aiohttp.ClientTimeout(total=15), ssl=False) as response:
                if response.status == 200:
                    content_type = response.headers.get('Content-Type', '')
                    if 'text/html' in content_type:
                        html = await response.text()
                        extracted_urls = await self.extract_urls(html, url)
                        
                        # Filter valid URLs
                        for extracted_url in extracted_urls:
                            if self.is_valid_url(extracted_url, base_domain):
                                found_urls.add(extracted_url)
                                self.discovered_urls.add(extracted_url)
        
        except Exception:
            pass
        
        return found_urls
    
    async def crawl(self, start_urls: List[str], progress_callback: Optional[Callable] = None) -> List[str]:
        """Crawl multiple starting URLs"""
        if not start_urls:
            return []
        
        # Get base domain from first URL
        parsed = urlparse(start_urls[0])
        base_domain = parsed.netloc
        
        if progress_callback:
            progress_callback(f"Starting crawl of {len(start_urls)} URLs...", 'info')
        
        connector = aiohttp.TCPConnector(limit=self.max_concurrent, ssl=False)
        async with aiohttp.ClientSession(
            connector=connector,
            headers={'User-Agent': self.user_agent}
        ) as session:
            
            # Crawl initial URLs
            for url in start_urls[:5]:  # Limit initial URLs to crawl
                if len(self.discovered_urls) >= self.max_urls:
                    break
                
                found = await self.crawl_url(url, base_domain, session, depth=0)
                
                if progress_callback and len(self.discovered_urls) % 10 == 0:
                    progress_callback(f"Discovered {len(self.discovered_urls)} URLs...", 'info')
                
                # Crawl discovered URLs (depth 1)
                if len(found) > 0 and self.max_depth > 0:
                    for new_url in list(found)[:10]:  # Limit recursive crawling
                        if len(self.discovered_urls) >= self.max_urls:
                            break
                        await self.crawl_url(new_url, base_domain, session, depth=1)
        
        if progress_callback:
            progress_callback(f"Crawling complete. Found {len(self.discovered_urls)} URLs", 'success')
        
        return sorted(list(self.discovered_urls))
