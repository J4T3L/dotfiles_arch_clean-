# ReconHub: Web-Based Reconnaissance Tool

Modern web application dengan GUI React untuk mengintegrasikan subfinder, httpx, katana, dan ffuf dalam satu platform yang user-friendly.

## User Review Required

> [!IMPORTANT]
> Rencana implementasi web application dengan fitur:
> - **Frontend**: React dengan modern UI/UX
> - **Backend**: Python Flask untuk menjalankan reconnaissance tools
> - **Real-time Updates**: WebSocket untuk progress tracking
> - **Dependencies**: Memerlukan httpx, subfinder, katana, ffuf terinstall di sistem
> - **Workflow**: Subfinder → Httpx → Katana → Ffuf (endpoint fuzzing)
> 
> Mohon konfirmasi jika ada preferensi khusus untuk tech stack atau fitur tambahan.

## Proposed Changes

### Backend API

#### [NEW] [backend/app.py](file:///home/superbia/my/backend/app.py)
- Flask API server dengan WebSocket support
- Endpoints: `/api/scan`, `/api/results`, `/api/history`, `/api/wordlists`
- Background task management untuk menjalankan tools
- Error handling dan logging

#### [NEW] [backend/recon_engine.py](file:///home/superbia/my/backend/recon_engine.py)
- Core logic untuk orchestration subfinder → httpx → katana → ffuf
- Subprocess management untuk menjalankan external tools
- Progress tracking dan status updates
- Result parsing dan formatting
- Ffuf integration untuk endpoint fuzzing dan validation

#### [NEW] [backend/requirements.txt](file:///home/superbia/my/backend/requirements.txt)
- Flask, Flask-CORS, Flask-SocketIO
- Python dependencies untuk backend

---

### Frontend Application

#### [NEW] [frontend/src/App.jsx](file:///home/superbia/my/frontend/src/App.jsx)
- Main application component
- Routing setup
- Global state management

#### [NEW] [frontend/src/index.css](file:///home/superbia/my/frontend/src/index.css)
- Design system dengan modern aesthetics
- Dark mode dengan glassmorphism effects
- Vibrant color palette
- Animation utilities
- Responsive grid system

#### [NEW] [frontend/src/components/Dashboard.jsx](file:///home/superbia/my/frontend/src/components/Dashboard.jsx)
- Main dashboard dengan scan input form
- Target domain input dengan validation
- Quick action buttons
- Recent scans overview

#### [NEW] [frontend/src/components/ScanProgress.jsx](file:///home/superbia/my/frontend/src/components/ScanProgress.jsx)
- Real-time progress visualization
- Multi-stage progress bar (subfinder → httpx → katana → ffuf)
- Live results streaming
- Animated transitions

#### [NEW] [frontend/src/components/ResultsViewer.jsx](file:///home/superbia/my/frontend/src/components/ResultsViewer.jsx)
- Interactive results display dengan filtering
- Tabbed view: Subdomains, Live Hosts, Crawled URLs, Active Endpoints
- Search dan filter functionality
- Export to JSON/CSV/TXT
- Fuzzing results dengan status codes

#### [NEW] [frontend/package.json](file:///home/superbia/my/frontend/package.json)
- React, Socket.io-client
- UI libraries dan dependencies

---

### Documentation

#### [NEW] [README.md](file:///home/superbia/my/README.md)
- Arsitektur overview
- Installation guide
- Usage instructions
- Screenshots

**Key Features**:
- 🎨 Modern, premium UI dengan dark mode
- 📊 Real-time progress tracking dengan WebSocket
- 🔍 Interactive results dengan filtering dan search
- 📥 Export results dalam multiple formats
- 📜 Scan history dengan resume capability
- ⚡ Responsive dan fast UI
- 🎯 One-click reconnaissance workflow
- 🔨 Endpoint fuzzing dengan ffuf untuk validasi endpoint aktif
- 📋 Customizable wordlists untuk fuzzing

**Tech Stack**:
- Frontend: React 18 + Vite
- Backend: Python Flask + Flask-SocketIO
- Styling: Modern CSS dengan custom design system
- Real-time: WebSocket communication

## Verification Plan

### Automated Setup
1. Initialize React app dengan Vite
2. Install backend dependencies
3. Verify tools (subfinder, httpx, katana) availability

### Manual Testing
1. Start backend server
2. Start frontend dev server
3. Perform test scan dengan domain example.com
4. Verify real-time updates berfungsi
5. Test export functionality
6. Validate responsive design di berbagai screen sizes
