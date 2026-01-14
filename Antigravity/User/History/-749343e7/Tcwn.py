
import requests
import concurrent.futures
import time
import urllib3

# Disable insecure request warnings (since we might hit strict HTTPS or self-signed certs)
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# Files to check
FILES_TO_CHECK = [
    '/home/superbia/my/filtered_endpoints.txt',
    '/home/superbia/my/sensitive_endpoints.txt'
]

OUTPUT_FILE = '/home/superbia/my/endpoint_check_results.txt'

def check_url(url):
    url = url.strip()
    if not url:
        return None
    
    try:
        start_time = time.time()
        # Timeout set to 5 seconds to avoid hanging
        response = requests.get(url, timeout=5, verify=False, allow_redirects=True)
        elapsed_time = time.time() - start_time
        
        status_code = response.status_code
        content_length = len(response.content)
        
        # Basic content checks
        is_json = 'application/json' in response.headers.get('Content-Type', '')
        error_keywords = ['error', 'exception', 'stack trace', 'mysql', 'syntax error']
        found_keywords = [kw for kw in error_keywords if kw in response.text.lower()]
        
        return {
            'url': url,
            'status': status_code,
            'time': f"{elapsed_time:.2f}s",
            'length': content_length,
            'keywords': found_keywords,
            'error': None
        }
    except Exception as e:
        return {
            'url': url,
            'status': 'ERROR',
            'time': "0.00s",
            'length': 0,
            'keywords': [],
            'error': str(e)
        }

def main():
    urls = set()
    for file_path in FILES_TO_CHECK:
        try:
            with open(file_path, 'r') as f:
                for line in f:
                    if line.strip().startswith('http'):
                        urls.add(line.strip())
        except FileNotFoundError:
            print(f"Warning: File not found: {file_path}")

    print(f"Found {len(urls)} unique URLs to check.")
    
    results = []
    # Use ThreadPoolExecutor for concurrent checking
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
        future_to_url = {executor.submit(check_url, url): url for url in urls}
        for future in concurrent.futures.as_completed(future_to_url):
            data = future.result()
            if data:
                results.append(data)
                # Print progress
                status_str = str(data['status'])
                if data['error']:
                    print(f"[{status_str}] {data['url']} - {data['error']}")
                else:
                    print(f"[{status_str}] {data['url']} - len:{data['length']}")

    # Write summary to file
    with open(OUTPUT_FILE, 'w') as f:
        f.write("Status | Length | Time | Keywords | URL\n")
        f.write("-" * 80 + "\n")
        for r in results:
            if r['status'] == 'ERROR':
                f.write(f"ERROR  | 0      | {r['time']} | {r['error']} | {r['url']}\n")
            else:
                keywords_str = ",".join(r['keywords']) if r['keywords'] else "-"
                f.write(f"{r['status']:<6} | {r['length']:<6} | {r['time']:<4} | {keywords_str:<8} | {r['url']}\n")

    print(f"\nResults saved to {OUTPUT_FILE}")

if __name__ == "__main__":
    main()
