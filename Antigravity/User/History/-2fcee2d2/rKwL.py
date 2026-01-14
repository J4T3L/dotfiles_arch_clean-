"""Subdomain Discovery Module - Enhanced Version"""

import asyncio
import dns.resolver
import dns.exception
import requests
import random
import string
from typing import List, Set, Callable, Optional
from pathlib import Path
import time

class SubdomainDiscovery:
    def __init__(self, wordlist_path: str = 'wordlists/subdomains.txt', max_concurrent: int = 100):
        self.wordlist_path = Path(wordlist_path)
        self.max_concurrent = max_concurrent
        self.resolver = dns.resolver.Resolver()
        self.resolver.timeout = 3
        self.resolver.lifetime = 3
        
        # Use public DNS servers for better results
        self.resolver.nameservers = [
            '8.8.8.8',      # Google
            '8.8.4.4',      # Google
            '1.1.1.1',      # Cloudflare
            '1.0.0.1',      # Cloudflare
        ]
        
        self.wildcard_ips = set()
        
    def load_wordlist(self) -> List[str]:
        """Load subdomain wordlist"""
        try:
            if self.wordlist_path.exists():
                with open(self.wordlist_path, 'r') as f:
                    words = [line.strip() for line in f if line.strip() and not line.startswith('#')]
                    return words
            else:
                # Fallback to built-in wordlist
                return self.get_default_wordlist()
        except Exception as e:
            return self.get_default_wordlist()
    
    def get_default_wordlist(self) -> List[str]:
        """Extended default wordlist if file not found"""
        return [
            'www', 'mail', 'ftp', 'localhost', 'webmail', 'smtp', 'pop', 'ns1', 'ns2',
            'webdisk', 'ns', 'cpanel', 'whm', 'autodiscover', 'autoconfig', 'm', 'mobile',
            'remote', 'blog', 'dev', 'staging', 'test', 'api', 'admin', 'portal', 'secure',
            'vpn', 'gateway', 'mail2', 'exchange', 'owa', 'dns', 'mx', 'email', 'direct',
            'support', 'shop', 'store', 'forum', 'community', 'help', 'cdn', 'static',
            'assets', 'img', 'images', 'media', 'files', 'download', 'upload', 'client',
            'demo', 'beta', 'alpha', 'preview', 'www2', 'backup', 'old', 'new', 'web',
            'crm', 'erp', 'sso', 'auth', 'login', 'signin', 'dashboard', 'panel', 'control',
            'status', 'monitor', 'stats', 'analytics', 'app', 'apps', 'service', 'services'
        ]
    
    async def check_wildcard(self, domain: str) -> bool:
        """Detect wildcard DNS"""
        # Generate random subdomain
        random_sub = ''.join(random.choices(string.ascii_lowercase, k=20))
        test_domain = f"{random_sub}.{domain}"
        
        try:
            loop = asyncio.get_event_loop()
            answers = await loop.run_in_executor(
                None,
                lambda: self.resolver.resolve(test_domain, 'A')
            )
            
            # If random subdomain resolves, it's wildcard
            for rdata in answers:
                self.wildcard_ips.add(str(rdata))
            
            return True
        except:
            return False
    
    async def check_subdomain(self, subdomain: str, domain: str) -> Optional[str]:
        """Check if a subdomain exists via DNS"""
        full_domain = f"{subdomain}.{domain}" if subdomain else domain
        
        try:
            loop = asyncio.get_event_loop()
            answers = await loop.run_in_executor(
                None,
                lambda: self.resolver.resolve(full_domain, 'A')
            )
            
            if answers:
                # Check if it's wildcard
                for rdata in answers:
                    if str(rdata) in self.wildcard_ips:
                        return None  # Skip wildcard results
                
                return full_domain
        except (dns.resolver.NXDOMAIN, dns.resolver.NoAnswer, dns.exception.Timeout):
            pass
        except Exception:
            pass
        
        return None
    
    async def bruteforce_dns(self, domain: str, progress_callback: Optional[Callable] = None) -> List[str]:
        """Bruteforce subdomains using wordlist"""
        wordlist = self.load_wordlist()
        found_subdomains = set()
        
        if progress_callback:
            progress_callback(f"Loaded {len(wordlist)} subdomain patterns", 'info')
        
        # Check for wildcard first
        if progress_callback:
            progress_callback("Checking for wildcard DNS...", 'info')
        
        is_wildcard = await self.check_wildcard(domain)
        if is_wildcard and progress_callback:
            progress_callback(f"Wildcard DNS detected, filtering results...", 'warning')
        
        # Create semaphore to limit concurrency
        semaphore = asyncio.Semaphore(self.max_concurrent)
        
        async def check_with_semaphore(subdomain):
            async with semaphore:
                result = await self.check_subdomain(subdomain, domain)
                if result:
                    found_subdomains.add(result)
                    if progress_callback:
                        progress_callback(f"Found: {result}", 'success')
                return result
        
        # Create tasks for all subdomains
        tasks = [check_with_semaphore(sub) for sub in wordlist]
        
        # Execute with progress updates
        total = len(tasks)
        completed = 0
        for coro in asyncio.as_completed(tasks):
            await coro
            completed += 1
            if progress_callback and completed % 50 == 0:
                progress_callback(f"DNS bruteforce: {completed}/{total} tested", 'info')
        
        return list(found_subdomains)
    
    async def query_crtsh(self, domain: str, progress_callback: Optional[Callable] = None) -> Set[str]:
        """Query Certificate Transparency logs via crt.sh"""
        found_subdomains = set()
        
        try:
            if progress_callback:
                progress_callback("Querying Certificate Transparency logs (crt.sh)...", 'info')
            
            url = f"https://crt.sh/?q=%.{domain}&output=json"
            
            loop = asyncio.get_event_loop()
            response = await loop.run_in_executor(
                None,
                lambda: requests.get(url, timeout=20)
            )
            
            if response.status_code == 200:
                data = response.json()
                for entry in data:
                    name_value = entry.get('name_value', '')
                    # Split by newline as crt.sh returns multiple domains
                    for subdomain in name_value.split('\n'):
                        subdomain = subdomain.strip().lower()
                        # Filter wildcards and ensure it's a subdomain of target
                        if subdomain.endswith(domain) and '*' not in subdomain:
                            found_subdomains.add(subdomain)
                
                if progress_callback:
                    progress_callback(f"CT logs: Found {len(found_subdomains)} subdomains", 'success')
        
        except Exception as e:
            if progress_callback:
                progress_callback(f"CT logs query failed: {str(e)}", 'warning')
        
        return found_subdomains
    
    async def query_hackertarget(self, domain: str, progress_callback: Optional[Callable] = None) -> Set[str]:
        """Query HackerTarget API"""
        found_subdomains = set()
        
        try:
            if progress_callback:
                progress_callback("Querying HackerTarget API...", 'info')
            
            url = f"https://api.hackertarget.com/hostsearch/?q={domain}"
            
            loop = asyncio.get_event_loop()
            response = await loop.run_in_executor(
                None,
                lambda: requests.get(url, timeout=15)
            )
            
            if response.status_code == 200:
                lines = response.text.split('\n')
                for line in lines:
                    if ',' in line:
                        subdomain = line.split(',')[0].strip()
                        if subdomain and subdomain.endswith(domain) and '*' not in subdomain:
                            found_subdomains.add(subdomain)
                
                if progress_callback:
                    progress_callback(f"HackerTarget: Found {len(found_subdomains)} subdomains", 'success')
        
        except Exception as e:
            if progress_callback:
                progress_callback(f"HackerTarget query skipped: {str(e)}", 'warning')
        
        return found_subdomains
    
    async def discover(self, domain: str, progress_callback: Optional[Callable] = None) -> List[str]:
        """Main discovery method combining multiple techniques"""
        all_subdomains = set()
        
        # Always add the main domain
        all_subdomains.add(domain)
        all_subdomains.add(f"www.{domain}")
        
        # Method 1: Certificate Transparency (Fast & Effective)
        if progress_callback:
            progress_callback("Phase 1: Certificate Transparency discovery", 'info')
        
        ct_task = self.query_crtsh(domain, progress_callback)
        
        # Method 2: HackerTarget (Additional passive source)
        if progress_callback:
            progress_callback("Phase 2: Passive API sources", 'info')
        
        ht_task = self.query_hackertarget(domain, progress_callback)
        
        # Run passive sources concurrently
        ct_results, ht_results = await asyncio.gather(ct_task, ht_task)
        all_subdomains.update(ct_results)
        all_subdomains.update(ht_results)
        
        if progress_callback:
            progress_callback(f"Passive sources: {len(all_subdomains)} unique subdomains", 'success')
        
        # Method 3: DNS Bruteforce (More aggressive)
        if progress_callback:
            progress_callback("Phase 3: DNS bruteforce enumeration", 'info')
        
        dns_subdomains = await self.bruteforce_dns(domain, progress_callback)
        all_subdomains.update(dns_subdomains)
        
        if progress_callback:
            progress_callback(
                f"Discovery complete: {len(all_subdomains)} total subdomains found",
                'success'
            )
        
        return sorted(list(all_subdomains))
