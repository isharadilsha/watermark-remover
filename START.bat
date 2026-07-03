@echo off
title WatermarkRemover AI - Launcher
color 0A

echo.
echo  =======================================================
echo    WatermarkRemover AI - Starting Up...
echo  =======================================================
echo.

:: Change to the project directory
cd /d "%~dp0"

echo  [1/3] Checking Python backend...
python --version >nul 2>&1
if errorlevel 1 (
    echo  ERROR: Python is not installed or not in PATH!
    echo  Please install Python from https://www.python.org
    pause
    exit /b 1
)

echo  [2/3] Checking Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo  ERROR: Node.js is not installed or not in PATH!
    echo  Please install Node.js from https://nodejs.org
    pause
    exit /b 1
)

:: Kill any existing instances on these ports
echo  [3/3] Clearing old processes...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":5000" 2^>nul') do (
    taskkill /PID %%a /F >nul 2>&1
)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":5173" 2^>nul') do (
    taskkill /PID %%a /F >nul 2>&1
)

echo.
echo  Starting AI Backend (port 5000)...
start "WR Backend" /MIN cmd /c "python backend.py"

echo  Waiting for backend to initialize...
timeout /t 3 /nobreak >nul

echo  Starting Frontend (port 5173)...
start "WR Frontend" /MIN cmd /c "npm run dev"

echo  Waiting for frontend to build...
timeout /t 5 /nobreak >nul

echo  Opening browser...
start "" "http://localhost:5173"

echo.
echo  =======================================================
echo    Both servers are now RUNNING!
echo.
echo    Backend:  http://localhost:5000
echo    Frontend: http://localhost:5173
echo.
echo    Close this window to STOP both servers.
echo  =======================================================
echo.

:: Keep this window alive to allow the user to close it
echo  Press any key to STOP the servers and exit...
pause >nul

:: Cleanup on exit
echo.
echo  Stopping servers...
taskkill /FI "WINDOWTITLE eq WR Backend*" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq WR Frontend*" /F >nul 2>&1
echo  All servers stopped. Goodbye!
timeout /t 2 /nobreak >nul
