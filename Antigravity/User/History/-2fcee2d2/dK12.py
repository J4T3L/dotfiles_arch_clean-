"""Subdomain Discovery Module - Native Python Implementation"""

import asyncio
import dns.resolver
import dns.exception
import requests
from typing import List, Set, Callable, Optional
from pathlib import Path
import time

class SubdomainDiscovery:
    def __init__(self, wordlist_path: str = 'wordlists/subdomains.txt', max_concurrent: int = 50):
        self.wordlist_path = Path(wordlist_path)
        self.max_concurrent = max_concurrent
        self.resolver = dns.resolver.Resolver()
        self.resolver.timeout = 5
        self.resolver.lifetime = 5
        
    def load_wordlist(self) -> List[str]:
        """Load subdomain wordlist"""
        try:
            if self.wordlist_path.exists():
                with open(self.wordlist_path, 'r') as f:
                    return [line.strip() for line in f if line.strip() and not line.startswith('#')]
            else:
                # Default mini wordlist if file doesn't exist
                return ['www', 'mail', 'ftp', 'admin', 'api', 'dev', 'test', 'staging', 
                       'blog', 'shop', 'portal', 'secure', 'vpn', 'remote', 'webmail']
        except Exception as e:
            return ['www', 'mail', 'api', 'admin']
    
    async def check_subdomain(self, subdomain: str, domain: str) -> Optional[str]:
        """Check if a subdomain exists via DNS"""
        full_domain = f"{subdomain}.{domain}"
        
        try:
            # Try to resolve A record
            loop = asyncio.get_event_loop()
            answers = await loop.run_in_executor(
                None, 
                lambda: self.resolver.resolve(full_domain, 'A')
            )
            if answers:
                return full_domain
        except (dns.resolver.NXDOMAIN, dns.resolver.NoAnswer, dns.exception.Timeout):
            pass
        except Exception:
            pass
        
        return None
    
    async def bruteforce_dns(self, domain: str, progress_callback: Optional[Callable] = None) -> List[str]:
        """Bruteforce subdomains using wordlist"""
        wordlist = self.load_wordlist()
        found_subdomains = []
        
        if progress_callback:
            progress_callback(f"Loaded {len(wordlist)} subdomain patterns", 'info')
        
        # Create semaphore to limit concurrency
        semaphore = asyncio.Semaphore(self.max_concurrent)
        
        async def check_with_semaphore(subdomain):
            async with semaphore:
                result = await self.check_subdomain(subdomain, domain)
                if result:
                    found_subdomains.append(result)
                    if progress_callback:
                        progress_callback(f"Found: {result}", 'success')
                return result
        
        # Create tasks for all subdomains
        tasks = [check_with_semaphore(sub) for sub in wordlist]
        
        # Execute with progress updates
        total = len(tasks)
        for i, coro in enumerate(asyncio.as_completed(tasks), 1):
            await coro
            if progress_callback and i % 10 == 0:
                progress_callback(f"DNS bruteforce progress: {i}/{total}", 'info')
        
        return found_subdomains
    
    async def query_crtsh(self, domain: str, progress_callback: Optional[Callable] = None) -> List[str]:
        """Query Certificate Transparency logs via crt.sh"""
        found_subdomains = set()
        
        try:
            if progress_callback:
                progress_callback("Querying Certificate Transparency logs...", 'info')
            
            url = f"https://crt.sh/?q=%.{domain}&output=json"
            
            loop = asyncio.get_event_loop()
            response = await loop.run_in_executor(
                None,
                lambda: requests.get(url, timeout=15)
            )
            
            if response.status_code == 200:
                data = response.json()
                for entry in data:
                    name_value = entry.get('name_value', '')
                    # Split by newline as crt.sh returns multiple domains
                    for subdomain in name_value.split('\n'):
                        subdomain = subdomain.strip().lower()
                        if subdomain.endswith(domain) and '*' not in subdomain:
                            found_subdomains.add(subdomain)
                
                if progress_callback:
                    progress_callback(f"Found {len(found_subdomains)} subdomains from CT logs", 'success')
        
        except Exception as e:
            if progress_callback:
                progress_callback(f"CT logs query failed: {str(e)}", 'warning')
        
        return list(found_subdomains)
    
    async def discover(self, domain: str, progress_callback: Optional[Callable] = None) -> List[str]:
        """Main discovery method combining multiple techniques"""
        all_subdomains = set()
        
        # Method 1: Certificate Transparency
        if progress_callback:
            progress_callback("Starting Certificate Transparency lookup...", 'info')
        
        ct_subdomains = await self.query_crtsh(domain, progress_callback)
        all_subdomains.update(ct_subdomains)
        
        # Method 2: DNS Bruteforce
        if progress_callback:
            progress_callback("Starting DNS bruteforce...", 'info')
        
        dns_subdomains = await self.bruteforce_dns(domain, progress_callback)
        all_subdomains.update(dns_subdomains)
        
        # Add the main domain itself
        all_subdomains.add(domain)
        
        return sorted(list(all_subdomains))
