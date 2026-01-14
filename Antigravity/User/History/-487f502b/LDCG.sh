#!/bin/bash

echo "🎨 Starting ReconHub Frontend..."

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Start dev server
echo "✅ Starting Vite dev server..."
npm run dev
