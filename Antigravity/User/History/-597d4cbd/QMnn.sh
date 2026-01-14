#!/bin/bash

echo "🔍 ReconHub Installation Verification Script"
echo "=============================================="
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check Python
echo -n "Checking Python... "
if command -v python3 &> /dev/null; then
    PYTHON_VERSION=$(python3 --version)
    echo -e "${GREEN}✓${NC} $PYTHON_VERSION"
else
    echo -e "${RED}✗ Python3 not found${NC}"
    exit 1
fi

# Check Node.js
echo -n "Checking Node.js... "
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo -e "${GREEN}✓${NC} $NODE_VERSION"
else
    echo -e "${YELLOW}⚠ Node.js not found (required for frontend development)${NC}"
fi

# Check npm
echo -n "Checking npm... "
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    echo -e "${GREEN}✓${NC} npm $NPM_VERSION"
else
    echo -e "${YELLOW}⚠ npm not found (required for frontend development)${NC}"
fi

echo ""
echo "🛠️  Checking Reconnaissance Tools:"
echo "-----------------------------------"

# Check Subfinder
echo -n "Checking Subfinder... "
if command -v subfinder &> /dev/null; then
    echo -e "${GREEN}✓ Installed${NC}"
else
    echo -e "${RED}✗ Not found${NC}"
    echo "   Install: go install -v github.com/projectdiscovery/subfinder/v2/cmd/subfinder@latest"
fi

# Check Httpx
echo -n "Checking Httpx... "
if command -v httpx &> /dev/null; then
    echo -e "${GREEN}✓ Installed${NC}"
else
    echo -e "${RED}✗ Not found${NC}"
    echo "   Install: go install -v github.com/projectdiscovery/httpx/cmd/httpx@latest"
fi

# Check Katana
echo -n "Checking Katana... "
if command -v katana &> /dev/null; then
    echo -e "${GREEN}✓ Installed${NC}"
else
    echo -e "${RED}✗ Not found${NC}"
    echo "   Install: go install github.com/projectdiscovery/katana/cmd/katana@latest"
fi

# Check Ffuf
echo -n "Checking Ffuf... "
if command -v ffuf &> /dev/null; then
    echo -e "${GREEN}✓ Installed${NC}"
else
    echo -e "${RED}✗ Not found${NC}"
    echo "   Install: go install github.com/ffuf/ffuf/v2@latest"
fi

echo ""
echo "📦 Checking Project Dependencies:"
echo "----------------------------------"

# Check backend dependencies
echo -n "Backend Python packages... "
if [ -f "backend/requirements.txt" ]; then
    if python3 -c "import flask, flask_cors, flask_socketio" 2>/dev/null; then
        echo -e "${GREEN}✓ Installed${NC}"
    else
        echo -e "${YELLOW}⚠ Not all packages installed${NC}"
        echo "   Run: cd backend && pip install -r requirements.txt"
    fi
else
    echo -e "${RED}✗ requirements.txt not found${NC}"
fi

# Check frontend dependencies
echo -n "Frontend npm packages... "
if [ -d "frontend/node_modules" ]; then
    echo -e "${GREEN}✓ Installed${NC}"
else
    echo -e "${YELLOW}⚠ Not installed${NC}"
    echo "   Run: cd frontend && npm install"
fi

echo ""
echo "📁 Checking Project Structure:"
echo "-------------------------------"

# Check key files
files=(
    "backend/app.py"
    "backend/recon_engine.py"
    "backend/requirements.txt"
    "frontend/src/App.jsx"
    "frontend/src/components/Dashboard.jsx"
    "frontend/src/components/ScanProgress.jsx"
    "frontend/src/components/ResultsViewer.jsx"
    "frontend/package.json"
    "README.md"
)

for file in "${files[@]}"; do
    echo -n "Checking $file... "
    if [ -f "$file" ]; then
        echo -e "${GREEN}✓${NC}"
    else
        echo -e "${RED}✗ Missing${NC}"
    fi
done

echo ""
echo "=============================================="
echo "✅ Verification Complete!"
echo ""
echo "📝 Next Steps:"
echo "1. Install any missing reconnaissance tools"
echo "2. Install Python dependencies: cd backend && pip install -r requirements.txt"
echo "3. Install Node dependencies: cd frontend && npm install"
echo "4. Start backend: cd backend && python app.py"
echo "5. Start frontend: cd frontend && npm run dev"
echo "6. Open http://localhost:3000 in your browser"
echo ""
