@echo off
REM Aureum Development Server Startup Script for Windows

echo 🚀 Starting Aureum Research Desk...
echo.

REM Start backend in background
echo 📖 Starting Backend (FastAPI) on http://localhost:8001...
cd backend
start "Aureum Backend" cmd /k python -m uvicorn server:app --reload --port 8001
timeout /t 3 /nobreak

REM Start frontend
echo 🎨 Starting Frontend (Vite) on http://localhost:5173...
cd ..
start "Aureum Frontend" cmd /k npm run dev

echo.
echo ✅ Services started successfully!
echo.
echo 📍 Frontend: http://localhost:5173
echo 📍 Backend:  http://localhost:8001
echo 📍 Backend API: http://localhost:8001/api
echo.
echo 💡 If you see a 500 error when analyzing:
echo    1. Check backend/server.py logs in the Backend window
echo    2. Verify GROQ_API_KEY is set in backend/.env
echo    3. If key is invalid, you can still use DEMO MODE
echo.
echo Close the Backend and Frontend windows to stop the services.
pause
