# ReconHub 🎯

Modern web-based reconnaissance platform that integrates **Subfinder**, **Httpx**, **Katana**, and **Ffuf** into a single powerful tool with a beautiful React GUI.

![ReconHub](https://img.shields.io/badge/Version-1.0-blue) ![Python](https://img.shields.io/badge/Python-3.8+-green) ![React](https://img.shields.io/badge/React-18-blue)

## ✨ Features

- 🎨 **Modern UI** - Beautiful dark mode interface with glassmorphism effects
- 📊 **Real-time Progress** - Live updates via WebSocket during scans
- 🔍 **Complete Workflow** - Automated reconnaissance pipeline
- 📥 **Export Results** - Download results in JSON, TXT, or CSV formats
- 🎯 **Interactive Results** - Tabbed interface with search and filtering
- 📜 **Scan History** - Track and review past scans

## 🛠️ Tech Stack

**Frontend:**
- React 18 + Vite
- Socket.io-client for real-time updates
- Modern CSS with custom design system

**Backend:**
- Python Flask + Flask-SocketIO
- WebSocket for real-time communication
- Subprocess orchestration for tools

## 📋 Prerequisites

You need to have these reconnaissance tools installed:

1. **Subfinder** - Subdomain discovery
   ```bash
   go install -v github.com/projectdiscovery/subfinder/v2/cmd/subfinder@latest
   ```

2. **Httpx** - HTTP probe
   ```bash
   go install -v github.com/projectdiscovery/httpx/cmd/httpx@latest
   ```

3. **Katana** - Web crawler
   ```bash
   go install github.com/projectdiscovery/katana/cmd/katana@latest
   ```

4. **Ffuf** - Web fuzzer
   ```bash
   go install github.com/ffuf/ffuf/v2@latest
   ```

Also required:
- Python 3.8+
- Node.js 16+ & npm (for frontend development)

## 🚀 Installation

### 1. Clone or navigate to the project directory

```bash
cd /home/superbia/my
```

### 2. Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 3. Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

## 🎮 Usage

### Start the Backend Server

```bash
cd backend
python app.py
```

The backend will start on `http://localhost:5000`

### Start the Frontend Development Server

In a new terminal:

```bash
cd frontend
npm run dev
```

The frontend will start on `http://localhost:3000`

### Access the Application

Open your browser and go to: **http://localhost:3000**

## 📖 How It Works

### Reconnaissance Workflow

```
1. 🔍 Subfinder  →  Discover subdomains
2. ✅ Httpx      →  Probe live hosts
3. 🕷️ Katana    →  Crawl for URLs
4. 🎯 Ffuf       →  Validate active endpoints
```

1. **Enter a target domain** (e.g., `example.com`)
2. **Click "Start Reconnaissance"**
3. **Watch real-time progress** as each tool runs
4. **Review results** in the interactive tabbed interface
5. **Export results** in your preferred format

## 📁 Project Structure

```
/home/superbia/my/
├── backend/
│   ├── app.py              # Flask server with WebSocket
│   ├── recon_engine.py     # Core reconnaissance logic
│   ├── requirements.txt    # Python dependencies
│   └── scans/              # Scan results directory (auto-created)
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx       # Main dashboard
│   │   │   ├── ScanProgress.jsx    # Real-time progress view
│   │   │   └── ResultsViewer.jsx   # Results display
│   │   ├── App.jsx         # Main app component
│   │   ├── main.jsx        # React entry point
│   │   └── index.css       # Design system & styles
│   ├── index.html          # HTML entry
│   ├── package.json        # Dependencies
│   └── vite.config.js      # Vite configuration
└── README.md
```

## 🔍 API Endpoints

- `GET /api/health` - Health check and tool status
- `GET /api/check-tools` - Verify installed tools
- `GET /api/scans` - List all scans
- `GET /api/scan/<scan_id>` - Get specific scan results

### WebSocket Events

- `start_scan` - Start a new reconnaissance scan
- `scan_progress` - Receive real-time progress updates
- `scan_complete` - Scan finished successfully
- `scan_error` - Scan encountered an error

## 🎨 Screenshots

The application features:
- Dark mode with vibrant gradient accents
- Glassmorphism card effects
- Smooth animations and transitions
- Responsive design for all screen sizes
- Real-time progress visualization
- Interactive results with filtering

## ⚙️ Configuration

### Backend Configuration

Edit `backend/app.py` to customize:
- Server host and port
- CORS settings
- Scan output directory

### Tool Timeouts

Edit `backend/recon_engine.py` to adjust:
- Tool execution timeouts
- Crawl depth for Katana
- Request limits

## 🐛 Troubleshooting

### Tools not found
Make sure all reconnaissance tools are in your PATH:
```bash
which subfinder httpx katana ffuf
```

### Backend connection errors
- Check if backend is running on port 5000
- Verify CORS settings
- Check firewall rules

### Frontend build issues
- Delete `node_modules` and reinstall: `npm install`
- Clear npm cache: `npm cache clean --force`

## 📝 License

This tool is for educational and authorized testing purposes only. Always ensure you have permission before scanning any targets.

## 🙏 Credits

Built with these amazing open-source tools:
- [Subfinder](https://github.com/projectdiscovery/subfinder) by ProjectDiscovery
- [Httpx](https://github.com/projectdiscovery/httpx) by ProjectDiscovery  
- [Katana](https://github.com/projectdiscovery/katana) by ProjectDiscovery
- [Ffuf](https://github.com/ffuf/ffuf) by ffuf

## 🤝 Contributing

Feel free to open issues or submit pull requests for improvements!

---

**Made with ❤️ for the security community**
