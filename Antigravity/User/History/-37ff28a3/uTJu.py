"""Directory Fuzzing Module - Native Python Implementation"""

import aiohttp
import asyncio
from typing import List, Dict, Callable, Optional
from pathlib import Path
from urllib.parse import urljoin

class DirectoryFuzzer:
    def __init__(self, wordlist_path: str = 'wordlists/directories.txt', max_concurrent: int = 30):
        self.wordlist_path = Path(wordlist_path)
        self.max_concurrent = max_concurrent
        self.user_agent = 'ReconHub/1.0'
        
    def load_wordlist(self) -> List[str]:
        """Load directory wordlist"""
        try:
            if self.wordlist_path.exists():
                with open(self.wordlist_path, 'r') as f:
                    return [line.strip() for line in f if line.strip() and not line.startswith('#')]
            else:
                # Default mini wordlist
                return [
                    'admin', 'api', 'backup', 'config', 'dashboard', 'data',
                    'dev', 'docs', 'download', 'files', 'images', 'includes',
                    'login', 'panel', 'private', 'public', 'static', 'test',
                    'tmp', 'upload', 'uploads', 'user', 'users', 'wp-admin',
                    'wp-content', 'assets', 'js', 'css', 'img', 'media'
                ]
        except Exception:
            return ['admin', 'api', 'login', 'panel']
    
    async def fuzz_path(self, base_url: str, path: str, session: aiohttp.ClientSession) -> Optional[Dict]:
        """Fuzz a single path"""
        full_url = urljoin(base_url, path)
        
        try:
            async with session.get(
                full_url,
                timeout=aiohttp.ClientTimeout(total=10),
                allow_redirects=False,
                ssl=False
            ) as response:
                status = response.status
                
                # Only report interesting status codes
                interesting_codes = [200, 201, 204, 301, 302, 307, 308, 401, 403]
                
                if status in interesting_codes:
                    return {
                        'url': full_url,
                        'status': status,
                        'content_length': int(response.headers.get('Content-Length', 0))
                    }
        
        except asyncio.TimeoutError:
            pass
        except Exception:
            pass
        
        return None
    
    async def fuzz(self, urls: List[str], progress_callback: Optional[Callable]= None) -> List[Dict]:
        """Fuzz directories for multiple URLs"""
        if not urls:
            return []
        
        wordlist = self.load_wordlist()
        found_paths = []
        
        if progress_callback:
            progress_callback(f"Loaded {len(wordlist)} directory patterns", 'info')
        
        # Limit to first 3 URLs to avoid too many requests
        urls_to_fuzz = urls[:3]
        
        connector = aiohttp.TCPConnector(limit=self.max_concurrent, ssl=False)
        async with aiohttp.ClientSession(
            connector=connector,
            headers={'User-Agent': self.user_agent}
        ) as session:
            
            semaphore = asyncio.Semaphore(self.max_concurrent)
            
            async def fuzz_with_semaphore(url, path):
                async with semaphore:
                    result = await self.fuzz_path(url, path, session)
                    if result:
                        found_paths.append(result)
                        if progress_callback:
                            progress_callback(
                                f"Found: {result['url']} [{result['status']}]",
                                'success'
                            )
                    return result
            
            # Create tasks for all URL + path combinations
            tasks = []
            for url in urls_to_fuzz:
                for path in wordlist:
                    tasks.append(fuzz_with_semaphore(url, path))
            
            total = len(tasks)
            if progress_callback:
                progress_callback(f"Fuzzing {total} paths...", 'info')
            
            for i, coro in enumerate(asyncio.as_completed(tasks), 1):
                await coro
                if progress_callback and i % 20 == 0:
                    progress_callback(f"Fuzzing progress: {i}/{total}", 'info')
        
        return found_paths
