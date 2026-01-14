# Tool Gabungan Reconnaissance: Subfinder + Httpx + Katana

Tool ini akan mengintegrasikan tiga tool reconnaissance populer untuk otomasi workflow web reconnaissance.

## User Review Required

> [!IMPORTANT]
> Mohon konfirmasi detail berikut sebelum implementasi:
> 
> 1. **Workflow**: Apakah urutan `Subfinder → Httpx → Katana` sudah sesuai?
> 2. **Bahasa**: Python, Go, atau Bash script?
> 3. **Dependencies**: Apakah httpx, subfinder, dan katana sudah terinstall?
> 4. **Output format**: JSON, TXT, CSV, atau kombinasi?
> 5. **Fitur tambahan**: Threading, filtering, atau progress indicator?

## Proposed Changes

### Recon Tool (Pilihan Default: Python)

Akan membuat tool dengan fitur:

#### [NEW] [recon-tool.py](file:///home/superbia/my/recon-tool.py)
- Main script dengan CLI interface
- Orchestration logic untuk menjalankan tool secara berurutan
- Error handling dan logging
- Output management

#### [NEW] [README.md](file:///home/superbia/my/README.md)
- Dokumentasi instalasi
- Cara penggunaan
- Contoh output

#### [NEW] [requirements.txt](file:///home/superbia/my/requirements.txt)
- Python dependencies (jika menggunakan Python)

**Workflow default**:
1. Subfinder: Discover subdomain dari target domain
2. Httpx: Probe subdomain yang ditemukan untuk cek mana yang live
3. Katana: Crawl subdomain live untuk menemukan endpoints

**Fitur default**:
- Output JSON dan TXT
- Progress indicator
- Configurable via CLI arguments
- Output tersimpan dalam folder terpisah per scan

## Verification Plan

### Manual Testing
1. Install dependencies yang diperlukan
2. Jalankan tool dengan domain test: `python recon-tool.py -d example.com`
3. Verifikasi output file terbuat dengan benar
4. Cek apakah ketiga tool terintegrasi dengan baik
