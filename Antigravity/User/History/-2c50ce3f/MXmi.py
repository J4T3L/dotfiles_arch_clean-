"""Native Python Reconnaissance Engine"""

import asyncio
import json
from datetime import datetime
from pathlib import Path
from typing import Optional, Callable

from core.subdomain_discovery import SubdomainDiscovery
from core.http_probe import HTTPProbe
from core.web_crawler import WebCrawler
from core.directory_fuzzer import DirectoryFuzzer
from config import Config

class ReconEngine:
    """Native Python reconnaissance engine - no external tools required"""
    
    def __init__(self, output_dir: str = 'scans'):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(exist_ok=True)
        
        # Initialize modules
        self.subdomain_discovery = SubdomainDiscovery(
            wordlist_path=Config.SUBDOMAIN_WORDLIST,
            max_concurrent=Config.MAX_CONCURRENT_DNS
        )
        self.http_probe = HTTPProbe(
            max_concurrent=Config.MAX_CONCURRENT_HTTP,
            timeout=Config.HTTP_TIMEOUT
        )
        self.web_crawler = WebCrawler(
            max_depth=Config.MAX_CRAWL_DEPTH,
            max_urls=Config.MAX_URLS_PER_DOMAIN,
            max_concurrent=Config.MAX_CONCURRENT_CRAWL
        )
        self.directory_fuzzer = DirectoryFuzzer(
            wordlist_path=Config.DIRECTORY_WORDLIST,
            max_concurrent=Config.MAX_CONCURRENT_FUZZ
        )
    
    def create_scan_directory(self, domain: str) -> Path:
        """Create directory for scan results"""
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        scan_dir = self.output_dir / f"{domain}_{timestamp}"
        scan_dir.mkdir(exist_ok=True)
        return scan_dir
    
    async def _run_full_scan_async(self, domain: str, progress_callback: Optional[Callable] = None):
        """Internal async scan method"""
        scan_dir = self.create_scan_directory(domain)
        
        results = {
            'domain': domain,
            'timestamp': datetime.now().isoformat(),
            'scan_dir': str(scan_dir),
            'subdomains': [],
            'liveHosts': [],
            'urls': [],
            'endpoints': []
        }
        
        try:
            # Stage 1: Subdomain Discovery
            if progress_callback:
                progress_callback('Stage 1/4: Subdomain Discovery', 'info', stage=0, progress=0)
            
            subdomains = await self.subdomain_discovery.discover(domain, progress_callback)
            results['subdomains'] = subdomains
            
            # Save subdomains
            subdomain_file = scan_dir / 'subdomains.txt'
            with open(subdomain_file, 'w') as f:
                f.write('\n'.join(subdomains))
            
            if progress_callback:
                progress_callback(
                    f'Subdomain discovery complete: {len(subdomains)} found',
                    'success',
                    stage=0,
                    progress=25,
                    stats={'subdomains': len(subdomains), 'liveHosts': 0, 'urls': 0, 'endpoints': 0}
                )
            
            # Stage 2: HTTP Probing
            if progress_callback:
                progress_callback('Stage 2/4: HTTP Probing', 'info', stage=1, progress=25)
            
            live_hosts = await self.http_probe.probe_domains(subdomains, progress_callback)
            
            # Extract just URLs for results
            live_urls = [host['url'] for host in live_hosts]
            results['liveHosts'] = live_urls
            
            # Save live hosts
            hosts_file = scan_dir / 'live_hosts.txt'
            with open(hosts_file, 'w') as f:
                f.write('\n'.join(live_urls))
            
            if progress_callback:
                progress_callback(
                    f'HTTP probing complete: {len(live_hosts)} live hosts',
                    'success',
                    stage=1,
                    progress=50,
                    stats={'subdomains': len(subdomains), 'liveHosts': len(live_hosts), 'urls': 0, 'endpoints': 0}
                )
            
            # Stage 3: Web Crawling
            if progress_callback:
                progress_callback('Stage 3/4: Web Crawling', 'info', stage=2, progress=50)
            
            if len(live_urls) > 0:
                discovered_urls = await self.web_crawler.crawl(live_urls, progress_callback)
                results['urls'] = discovered_urls
                
                # Save URLs
                urls_file = scan_dir / 'urls.txt'
                with open(urls_file, 'w') as f:
                    f.write('\n'.join(discovered_urls))
            else:
                results['urls'] = []
            
            if progress_callback:
                progress_callback(
                    f'Web crawling complete: {len(results["urls"])} URLs',
                    'success',
                    stage=2,
                    progress=75,
                    stats={
                        'subdomains': len(subdomains),
                        'liveHosts': len(live_hosts),
                        'urls': len(results['urls']),
                        'endpoints': 0
                    }
                )
            
            # Stage 4: Directory Fuzzing
            if progress_callback:
                progress_callback('Stage 4/4: Directory Fuzzing', 'info', stage=3, progress=75)
            
            if len(live_urls) > 0:
                endpoints = await self.directory_fuzzer.fuzz(live_urls, progress_callback)
                results['endpoints'] = endpoints
                
                # Save endpoints
                endpoints_file = scan_dir / 'endpoints.json'
                with open(endpoints_file, 'w') as f:
                    json.dump(endpoints, f, indent=2)
            else:
                results['endpoints'] = []
            
            if progress_callback:
                progress_callback(
                    f'Directory fuzzing complete: {len(results["endpoints"])} endpoints',
                    'success',
                    stage=3,
                    progress=100,
                    stats={
                        'subdomains': len(subdomains),
                        'liveHosts': len(live_hosts),
                        'urls': len(results['urls']),
                        'endpoints': len(results['endpoints'])
                    }
                )
            
            # Save complete results
            results_file = scan_dir / 'results.json'
            with open(results_file, 'w') as f:
                json.dump(results, f, indent=2)
            
            return {
                'success': True,
                'results': results
            }
        
        except Exception as e:
            if progress_callback:
                progress_callback(f'Scan failed: {str(e)}', 'error')
            return {
                'success': False,
                'error': str(e),
                'partial_results': results
            }
    
    def run_full_scan(self, domain: str, progress_callback: Optional[Callable] = None):
        """Run complete reconnaissance workflow (sync wrapper)"""
        # Create new event loop for this scan
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            result = loop.run_until_complete(
                self._run_full_scan_async(domain, progress_callback)
            )
            return result
        finally:
            loop.close()
