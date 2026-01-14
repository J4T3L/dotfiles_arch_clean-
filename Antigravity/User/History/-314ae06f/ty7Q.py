"""Configuration for ReconHub reconnaissance engine"""

class Config:
    # Concurrency settings
    MAX_CONCURRENT_DNS = 100  # Increased for faster discovery
    MAX_CONCURRENT_HTTP = 20
    MAX_CONCURRENT_CRAWL = 10
    MAX_CONCURRENT_FUZZ = 30
    
    # Timeout settings (seconds)
    DNS_TIMEOUT = 5
    HTTP_TIMEOUT = 10
    CRAWL_TIMEOUT = 15
    
    # Crawling settings
    MAX_CRAWL_DEPTH = 2
    MAX_URLS_PER_DOMAIN = 500  # Increased for better discovery
    
    # Fuzzing settings
    MAX_FUZZ_PATHS = 500
    
    # Wordlist paths
    SUBDOMAIN_WORDLIST = 'wordlists/subdomains.txt'
    DIRECTORY_WORDLIST = 'wordlists/directories.txt'
    
    # Output settings
    OUTPUT_DIR = 'scans'
    
    # User agent
    USER_AGENT = 'ReconHub/1.0 (Security Research)'
    
    # Rate limiting
    REQUESTS_PER_SECOND = 10
