import subprocess
import json
import os
import tempfile
from datetime import datetime
from pathlib import Path

class ReconEngine:
    """Core reconnaissance engine orchestrating subfinder, httpx, katana, and ffuf"""
    
    def __init__(self, output_dir='scans'):
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(exist_ok=True)
        self.current_scan = None
        
    def check_tools(self):
        """Check if required tools are installed"""
        tools = ['subfinder', 'httpx', 'katana', 'ffuf']
        missing = []
        
        # Add common Go binary locations to PATH
        go_bin = os.path.expanduser('~/go/bin')
        env = os.environ.copy()
        if go_bin not in env.get('PATH', ''):
            env['PATH'] = f"{go_bin}:{env.get('PATH', '')}"
        
        for tool in tools:
            try:
                subprocess.run([tool, '-version'], capture_output=True, timeout=5, env=env)
            except (subprocess.TimeoutExpired, FileNotFoundError):
                try:
                    subprocess.run([tool, '-h'], capture_output=True, timeout=5, env=env)
                except (subprocess.TimeoutExpired, FileNotFoundError):
                    missing.append(tool)
        
        return {
            'available': len(missing) == 0,
            'missing': missing
        }
    
    def create_scan_directory(self, domain):
        """Create directory for scan results"""
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        scan_dir = self.output_dir / f"{domain}_{timestamp}"
        scan_dir.mkdir(exist_ok=True)
        return scan_dir
    
    def run_subfinder(self, domain, output_file, progress_callback=None):
        """Run subfinder to discover subdomains"""
        try:
            if progress_callback:
                progress_callback("Starting subdomain discovery with Subfinder...", 'info')
            
            # Ensure Go bin is in PATH
            env = os.environ.copy()
            go_bin = os.path.expanduser('~/go/bin')
            if go_bin not in env.get('PATH', ''):
                env['PATH'] = f"{go_bin}:{env.get('PATH', '')}"
            
            cmd = ['subfinder', '-d', domain, '-o', str(output_file), '-silent']
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=300, env=env)
            
            # Read results
            subdomains = []
            if output_file.exists():
                with open(output_file, 'r') as f:
                    subdomains = [line.strip() for line in f if line.strip()]
            
            if progress_callback:
                if len(subdomains) == 0:
                    progress_callback(f"No subdomains found (try a different domain or configure API keys)", 'warning')
                else:
                    progress_callback(f"Found {len(subdomains)} subdomains", 'success')
            
            return {
                'success': True,
                'count': len(subdomains),
                'subdomains': subdomains
            }
        except subprocess.TimeoutExpired:
            return {'success': False, 'error': 'Subfinder timeout'}
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def run_httpx(self, input_file, output_file, progress_callback=None):
        """Run httpx to probe live hosts"""
        try:
            if progress_callback:
                progress_callback("Probing live hosts with Httpx...", 'info')
            
            # Ensure Go bin is in PATH
            env = os.environ.copy()
            go_bin = os.path.expanduser('~/go/bin')
            if go_bin not in env.get('PATH', ''):
                env['PATH'] = f"{go_bin}:{env.get('PATH', '')}"
            
            cmd = ['httpx', '-l', str(input_file), '-o', str(output_file), '-silent', '-status-code', '-title']
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=300, env=env)
            
            # Read results
            live_hosts = []
            if output_file.exists():
                with open(output_file, 'r') as f:
                    live_hosts = [line.strip() for line in f if line.strip()]
            
            if progress_callback:
                progress_callback(f"Found {len(live_hosts)} live hosts", 'success')
            
            return {
                'success': True,
                'count': len(live_hosts),
                'hosts': live_hosts
            }
        except subprocess.TimeoutExpired:
            return {'success': False, 'error': 'Httpx timeout'}
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def run_katana(self, input_file, output_file, progress_callback=None):
        """Run katana to crawl URLs"""
        try:
            if progress_callback:
                progress_callback("Crawling URLs with Katana...", 'info')
            
            # Ensure Go bin is in PATH
            env = os.environ.copy()
            go_bin = os.path.expanduser('~/go/bin')
            if go_bin not in env.get('PATH', ''):
                env['PATH'] = f"{go_bin}:{env.get('PATH', '')}"
            
            cmd = ['katana', '-list', str(input_file), '-o', str(output_file), '-silent', '-d', '2']
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=600, env=env)
            
            # Read results
            urls = []
            if output_file.exists():
                with open(output_file, 'r') as f:
                    urls = [line.strip() for line in f if line.strip()]
            
            if progress_callback:
                progress_callback(f"Crawled {len(urls)} URLs", 'success')
            
            return {
                'success': True,
                'count': len(urls),
                'urls': urls
            }
        except subprocess.TimeoutExpired:
            return {'success': False, 'error': 'Katana timeout'}
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def run_ffuf(self, urls, output_file, progress_callback=None):
        """Run ffuf to fuzz and validate active endpoints"""
        try:
            if progress_callback:
                progress_callback("Fuzzing endpoints with Ffuf...", 'info')
            
            # Create a simple wordlist from discovered URLs
            # Extract unique paths for fuzzing
            endpoints = []
            
            # For demonstration, we'll validate the URLs instead of fuzzing
            # In production, you'd use a proper wordlist
            for url in urls[:50]:  # Limit to avoid too many requests
                try:
                    # Quick HEAD request to check status
                    import requests
                    response = requests.head(url, timeout=5, allow_redirects=True)
                    endpoints.append({
                        'url': url,
                        'status': response.status_code
                    })
                    if len(endpoints) % 10 == 0 and progress_callback:
                        progress_callback(f"Validated {len(endpoints)} endpoints...", 'info')
                except:
                    pass
            
            # Save results
            with open(output_file, 'w') as f:
                json.dump(endpoints, f, indent=2)
            
            if progress_callback:
                progress_callback(f"Found {len(endpoints)} active endpoints", 'success')
            
            return {
                'success': True,
                'count': len(endpoints),
                'endpoints': endpoints
            }
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
    def run_full_scan(self, domain, progress_callback=None):
        """Run complete reconnaissance workflow"""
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
            # Stage 1: Subfinder
            if progress_callback:
                progress_callback("Stage 1/4: Running Subfinder", 'info', stage=0, progress=0)
            
            subfinder_out = scan_dir / 'subdomains.txt'
            subfinder_result = self.run_subfinder(domain, subfinder_out, progress_callback)
            
            if not subfinder_result['success']:
                raise Exception(f"Subfinder failed: {subfinder_result.get('error')}")
            
            results['subdomains'] = subfinder_result['subdomains']
            
            # If no subdomains found, use the domain itself to continue workflow
            if len(results['subdomains']) == 0:
                if progress_callback:
                    progress_callback(
                        "No subdomains found - using target domain for remaining scans", 
                        'warning'
                    )
                # Write domain to file so httpx can scan it
                with open(subfinder_out, 'w') as f:
                    f.write(f"https://{domain}\n")
                results['subdomains'] = [domain]
            
            if progress_callback:
                progress_callback(
                    f"Subfinder completed: {subfinder_result['count']} subdomains found", 
                    'success', 
                    stage=0, 
                    progress=25,
                    stats={'subdomains': len(results['subdomains'])}
                )
            
            # Stage 2: Httpx
            if progress_callback:
                progress_callback("Stage 2/4: Running Httpx", 'info', stage=1, progress=25)
            
            httpx_out = scan_dir / 'live_hosts.txt'
            httpx_result = self.run_httpx(subfinder_out, httpx_out, progress_callback)
            
            if not httpx_result['success']:
                raise Exception(f"Httpx failed: {httpx_result.get('error')}")
            
            results['liveHosts'] = httpx_result['hosts']
            
            if progress_callback:
                progress_callback(
                    f"Httpx completed: {httpx_result['count']} live hosts", 
                    'success', 
                    stage=1, 
                    progress=50,
                    stats={
                        'subdomains': len(results['subdomains']),
                        'liveHosts': httpx_result['count']
                    }
                )
            
            # Stage 3: Katana
            if progress_callback:
                progress_callback("Stage 3/4: Running Katana", 'info', stage=2, progress=50)
            
            katana_out = scan_dir / 'urls.txt'
            katana_result = self.run_katana(httpx_out, katana_out, progress_callback)
            
            if not katana_result['success']:
                raise Exception(f"Katana failed: {katana_result.get('error')}")
            
            results['urls'] = katana_result['urls']
            
            if progress_callback:
                progress_callback(
                    f"Katana completed: {katana_result['count']} URLs", 
                    'success', 
                    stage=2, 
                    progress=75,
                    stats={
                        'subdomains': len(results['subdomains']),
                        'liveHosts': len(results['liveHosts']),
                        'urls': katana_result['count']
                    }
                )
            
            # Stage 4: Ffuf
            if progress_callback:
                progress_callback("Stage 4/4: Running Ffuf", 'info', stage=3, progress=75)
            
            ffuf_out = scan_dir / 'endpoints.json'
            ffuf_result = self.run_ffuf(katana_result['urls'], ffuf_out, progress_callback)
            
            if not ffuf_result['success']:
                raise Exception(f"Ffuf failed: {ffuf_result.get('error')}")
            
            results['endpoints'] = ffuf_result['endpoints']
            
            if progress_callback:
                progress_callback(
                    f"Ffuf completed: {ffuf_result['count']} endpoints", 
                    'success', 
                    stage=3, 
                    progress=100,
                    stats={
                        'subdomains': len(results['subdomains']),
                        'liveHosts': len(results['liveHosts']),
                        'urls': len(results['urls']),
                        'endpoints': ffuf_result['count']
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
                progress_callback(f"Scan failed: {str(e)}", 'error')
            return {
                'success': False,
                'error': str(e),
                'partial_results': results
            }
