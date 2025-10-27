@echo off
REM CloudSaver AI - Quick Setup Script for Windows

echo.
echo ========================================
echo CloudSaver AI - Quick Setup
echo ========================================
echo.

REM Check for Docker
where docker >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Docker not found. Please install Docker Desktop first.
    echo Visit: https://docs.docker.com/desktop/windows/install/
    pause
    exit /b 1
)

echo [OK] Docker found
echo.

REM Check if .env exists
if not exist "backend\.env" (
    echo Creating environment configuration...
    copy backend\.env.example backend\.env
    echo [OK] Environment configured
    echo.
    echo IMPORTANT: Edit backend\.env and set a secure SECRET_KEY
    echo.
) else (
    echo [OK] Environment configuration found
    echo.
)

echo Building and starting services...
echo This may take a few minutes on first run...
echo.

REM Build and start services
docker-compose up -d --build

echo.
echo Waiting for services to be ready...
timeout /t 10 /nobreak >nul

echo.
echo ========================================
echo CloudSaver AI is ready!
echo ========================================
echo.
echo Access the application:
echo   Frontend:  http://localhost
echo   Backend:   http://localhost:8000
echo   API Docs:  http://localhost:8000/docs
echo.
echo Next steps:
echo   1. Open http://localhost in your browser
echo   2. Create an account
echo   3. Add your cloud accounts
echo   4. Start optimizing costs!
echo.
echo For more information, see README.md
echo.
pause
