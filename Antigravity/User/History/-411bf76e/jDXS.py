"""HTTP Probing Module - Native Python Implementation"""

import aiohttp
import asyncio
from typing import List, Dict, Callable, Optional
from urllib.parse import urlparse
import re

class HTTPProbe:
    def __init__(self, max_concurrent: int = 20, timeout: int = 10):
        self.max_concurrent = max_concurrent
        self.timeout = aiohttp.ClientTimeout(total=timeout)
        self.user_agent = 'ReconHub/1.0'
        
    def extract_title(self, html: str) -> str:
        """Extract title from HTML"""
        try:
            match = re.search(r'<title[^>]*>([^<]+)</title>', html, re.IGNORECASE)
            if match:
                return match.group(1).strip()
        except:
            pass
        return ''
    
    async def probe_url(self, url: str, session: aiohttp.ClientSession) -> Optional[Dict]:
        """Probe a single URL"""
        # Ensure URL has scheme
        if not url.startswith(('http://', 'https://')):
            # Try HTTPS first
            url = f'https://{url}'
        
        try:
            async with session.get(url, timeout=self.timeout, allow_redirects=True, ssl=False) as response:
                status_code = response.status
                
                # Only read content for successful responses
                if status_code < 400:
                    try:
                        html = await response.text()
                        title = self.extract_title(html)
                    except:
                        title = ''
                else:
                    title = ''
                
                return {
                    'url': str(response.url),
                    'status': status_code,
                    'title': title,
                    'content_type': response.headers.get('Content-Type', ''),
                    'content_length': response.headers.get('Content-Length', '0')
                }
        
        except asyncio.TimeoutError:
            # Try HTTP if HTTPS failed with timeout
            if url.startswith('https://'):
                try:
                    http_url = url.replace('https://', 'http://')
                    async with session.get(http_url, timeout=self.timeout, allow_redirects=True) as response:
                        return {
                            'url': str(response.url),
                            'status': response.status,
                            'title': '',
                            'content_type': response.headers.get('Content-Type', ''),
                            'content_length': response.headers.get('Content-Length', '0')
                        }
                except:
                    pass
        except Exception:
            pass
        
        return None
    
    async def probe_domains(self, domains: List[str], progress_callback: Optional[Callable] = None) -> List[Dict]:
        """Probe multiple domains/URLs"""
        live_hosts = []
        
        if progress_callback:
            progress_callback(f"Probing {len(domains)} hosts...", 'info')
        
        connector = aiohttp.TCPConnector(limit=self.max_concurrent, ssl=False)
        async with aiohttp.ClientSession(
            connector=connector,
            headers={'User-Agent': self.user_agent}
        ) as session:
            
            semaphore = asyncio.Semaphore(self.max_concurrent)
            
            async def probe_with_semaphore(domain):
                async with semaphore:
                    result = await self.probe_url(domain, session)
                    if result:
                        live_hosts.append(result)
                        if progress_callback:
                            progress_callback(
                                f"Live: {result['url']} [{result['status']}]",
                                'success'
                            )
                    return result
            
            tasks = [probe_with_semaphore(domain) for domain in domains]
            
            total = len(tasks)
            for i, coro in enumerate(asyncio.as_completed(tasks), 1):
                await coro
                if progress_callback and i % 5 == 0:
                    progress_callback(f"HTTP probe progress: {i}/{total}", 'info')
        
        return live_hosts
