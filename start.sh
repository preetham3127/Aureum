#!/bin/bash
# Aureum Development Server Startup Script

echo "🚀 Starting Aureum Research Desk..."
echo ""

# Start backend in background
echo "📖 Starting Backend (FastAPI) on http://localhost:8001..."
cd backend
pip install -r requirements.txt > /dev/null 2>&1
python -m uvicorn server:app --reload --port 8001 &
BACKEND_PID=$!
sleep 2

# Start frontend in new terminal
echo "🎨 Starting Frontend (Vite) on http://localhost:5173..."
cd ..
npm install > /dev/null 2>&1
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ Services started successfully!"
echo ""
echo "📍 Frontend: http://localhost:5173"
echo "📍 Backend:  http://localhost:8001"
echo "📍 Backend API: http://localhost:8001/api"
echo ""
echo "Press Ctrl+C to stop all services..."
echo ""

# Wait for both processes
wait $BACKEND_PID $FRONTEND_PID
