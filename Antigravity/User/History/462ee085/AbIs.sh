#!/bin/bash

echo "🚀 Starting ReconHub Backend..."

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python -m venv venv
fi

# Activate virtual environment and install dependencies
echo "📥 Installing dependencies..."
source venv/bin/activate
pip install -q -r requirements.txt

# Start the server
echo "✅ Starting Flask server..."
python app.py
