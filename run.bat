@echo off
echo Starting UrbanPulse AI Dashboard...

start "Backend API" cmd /k "cd backend && .\venv\Scripts\python main.py"
start "IoT Simulator" cmd /k "cd simulator && ..\backend\venv\Scripts\python main.py"
start "Frontend UI" cmd /k "cd frontend && npm run dev"

echo All services started! Check the opened terminal windows.
