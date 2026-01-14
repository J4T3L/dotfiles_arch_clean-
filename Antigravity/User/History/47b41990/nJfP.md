# ReconHub Native Backend Implementation Plan

Complete rebuild of the reconnaissance backend using **pure Python** - no external Go tools required.

## Overview

Building a self-contained reconnaissance engine with native Python libraries that provides the same functionality as Subfinder, Httpx, Katana, and Ffuf.

## Architecture

```
Native Python Backend
├── Subdomain Discovery (replaces Subfinder)
│   ├── DNS Enumeration with wordlists
│   ├── Certificate Transparency logs
│   └── Search engine passive recon
├── HTTP Probing (replaces Httpx)
│   ├── Async HTTP requests
│   ├── Status code detection
│   └── Response analysis
├── Web Crawler (replaces Katana)
│   ├── BeautifulSoup HTML parsing
│   ├── Recursive link extraction
│   └── JavaScript endpoint discovery
└── Directory Fuzzer (replaces Ffuf)
    ├── Path enumeration
    ├── Wordlist-based fuzzing
    └── Response filtering
```

## Technology Stack

**Core Libraries**:
- `aiohttp` - Async HTTP client/server
- `dnspython` - DNS operations
- `beautifulsoup4` - HTML/XML parsing
- `requests` - Fallback sync HTTP
- `Flask + Flask-SocketIO` - API server (keep existing)

**New Features**:
- Built-in wordlists
- Async/concurrent operations
- Progress tracking for each operation
- Better error handling

## Proposed Changes

### Core Reconnaissance Engine

#### [NEW] [backend/core/subdomain_discovery.py](file:///home/superbia/my/backend/core/subdomain_discovery.py)
**Subdomain Discovery Module**
- DNS bruteforce with wordlists
- Certificate Transparency log querying (crt.sh API)
- Passive DNS via API services
- Zone transfer attempts
- Configurable concurrency

#### [NEW] [backend/core/http_probe.py](file:///home/superbia/my/backend/core/http_probe.py)
**HTTP Probing Module**
- Async HTTP/HTTPS requests
- Status code & title extraction
- Response header analysis
- SSL certificate validation
- Redirect following
- Timeout handling

#### [NEW] [backend/core/web_crawler.py](file:///home/superbia/my/backend/core/web_crawler.py)
**Web Crawler Module**
- BeautifulSoup HTML parsing
- Recursive link discovery
- JavaScript file extraction
- Form & input detection
- API endpoint discovery
- Depth limiting

#### [NEW] [backend/core/directory_fuzzer.py](file:///home/superbia/my/backend/core/directory_fuzzer.py)
**Directory Fuzzing Module**
- Path enumeration with wordlists
- Status code filtering
- Content-length analysis
- Response similarity detection
- Virtual host discovery

---

### Wordlists & Configuration

#### [NEW] [backend/wordlists/subdomains.txt](file:///home/superbia/my/backend/wordlists/subdomains.txt)
Common subdomain wordlist (top 1000)

#### [NEW] [backend/wordlists/directories.txt](file:///home/superbia/my/backend/wordlists/directories.txt)
Common directory/file paths

#### [NEW] [backend/config.py](file:///home/superbia/my/backend/config.py)
Configuration management:
- Concurrency limits
- Timeout settings
- Wordlist paths
- Output directories

---

### Updated Main Files

#### [MODIFY] [backend/app.py](file:///home/superbia/my/backend/app.py)
- Keep existing Flask/SocketIO structure
- Update imports to use new native modules
- Same WebSocket events

#### [REPLACE] [backend/recon_engine.py](file:///home/superbia/my/backend/recon_engine.py)
- Complete rewrite using native modules
- Better progress tracking
- Improved error handling
- Same interface for frontend compatibility

#### [UPDATE] [backend/requirements.txt](file:///home/superbia/my/backend/requirements.txt)
New dependencies:
```
Flask==3.0.0
Flask-CORS==4.0.0
Flask-SocketIO==5.3.5
python-socketio==5.10.0
aiohttp==3.9.1
dnspython==2.4.2
beautifulsoup4==4.12.2
lxml==4.9.3
requests==2.31.0
```

---

## Implementation Details

### 1. Subdomain Discovery

**Methods**:
1. **DNS Bruteforce**: Use dnspython to query DNS records with wordlist
2. **Certificate Transparency**: Query crt.sh for certificate logs
3. **Passive DNS**: Optional - use public APIs

**Concurrency**: 50-100 concurrent DNS queries

### 2. HTTP Probing

**Features**:
- Async requests with aiohttp
- Support both HTTP and HTTPS
- Extract title from HTML
- Record response time
- Follow redirects (configurable)

**Output**: List of live URLs with metadata

### 3. Web Crawling

**Features**:
- Parse HTML with BeautifulSoup
- Extract all `<a>`, `<script>`, `<form>` tags
- Discover API endpoints in JavaScript
- Respect depth limits
- De-duplicate URLs

**Output**: Unique URLs discovered

### 4. Directory Fuzzing

**Features**:
- Wordlist-based path enumeration
- Filter by status codes (200, 301, 302, 403)
- Detect wildcard responses
- Content-length comparison

**Output**: Valid paths/directories found

---

## Benefits

✅ **No External Dependencies** - Pure Python
✅ **Easy Deployment** - `pip install` only
✅ **Cross-Platform** - Works everywhere Python works
✅ **Customizable** - Full control over implementation
✅ **Portable** - No compilation needed
✅ **Integrated** - Better error handling & logging

## Performance Considerations

- Use `asyncio` for I/O-bound operations
- Concurrent DNS queries (dnspython + asyncio)
- Connection pooling for HTTP requests
- Rate limiting to avoid overwhelming targets
- Memory-efficient streaming for large wordlists

## Migration Path

1. ✅ Remove old backend dependencies
2. Create new module structure
3. Implement core modules one by one
4. Update recon_engine.py to use native modules
5. Test each module independently
6. Integration testing
7. Update documentation

## Verification Plan

### Unit Testing
- Test each module independently
- Mock DNS/HTTP responses
- Validate wordlist loading

### Integration Testing
- Test full workflow with test domain
- Verify WebSocket updates work correctly
- Check output format compatibility
- Performance benchmarking

### Production Testing
- Test with real domains
- Verify rate limiting works
- Check memory usage
- Monitor execution time
