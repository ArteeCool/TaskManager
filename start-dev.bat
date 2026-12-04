@echo off
setlocal
rem Starts the TaskManager stack: Postgres (Docker), backend (nodemon :5678), frontend (Vite :5173).
rem Safe to run twice: anything already listening on its port is left alone.

set "ROOT=%~dp0"
set "DOCKER_EXE=C:\Program Files\Docker\Docker\Docker Desktop.exe"
title TaskManager launcher

rem ---- 1. Docker + Postgres -------------------------------------------------
docker info >nul 2>&1
if errorlevel 1 (
    echo Starting Docker Desktop...
    start "" "%DOCKER_EXE%"
)

set /a tries=0
:wait_docker
docker info >nul 2>&1
if not errorlevel 1 goto docker_ready
set /a tries+=1
if %tries% geq 90 (
    echo Docker did not start within 3 minutes. Open Docker Desktop and check for errors.
    pause
    exit /b 1
)
ping -n 3 127.0.0.1 >nul
goto wait_docker

:docker_ready
echo Docker is running. Starting database...
pushd "%ROOT%"
docker compose up -d postgres
popd

set /a tries=0
:wait_db
docker exec db pg_isready -U postgres >nul 2>&1
if not errorlevel 1 goto db_ready
set /a tries+=1
if %tries% geq 60 (
    echo Postgres did not become ready within 2 minutes.
    pause
    exit /b 1
)
ping -n 3 127.0.0.1 >nul
goto wait_db

:db_ready
echo Database is ready.

rem ---- 2. Backend -----------------------------------------------------------
netstat -ano | findstr /r /c:":5678 .*LISTENING" >nul
if errorlevel 1 (
    echo Starting backend on port 5678...
    start "TaskManager Backend" /min cmd /k "cd /d "%ROOT%backend" && npm run dev"
) else (
    echo Backend already running on port 5678.
)

rem ---- 3. Frontend ----------------------------------------------------------
netstat -ano | findstr /r /c:":5173 .*LISTENING" >nul
if errorlevel 1 (
    echo Starting frontend on port 5173...
    start "TaskManager Frontend" /min cmd /k "cd /d "%ROOT%frontend" && npm run dev"
) else (
    echo Frontend already running on port 5173.
)

echo.
echo TaskManager is up: http://localhost:5173
ping -n 6 127.0.0.1 >nul
endlocal
