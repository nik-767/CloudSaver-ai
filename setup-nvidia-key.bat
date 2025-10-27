@echo off
echo Setting up NVIDIA API Key for CloudSaver AI...
echo.

cd backend

REM Check if .env exists
if exist .env (
    echo .env file exists. Appending NVIDIA_API_KEY...
    echo. >> .env
    echo # NVIDIA AI API >> .env
    echo NVIDIA_API_KEY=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 >> .env
) else (
    echo Creating new .env file...
    (
        echo DATABASE_URL=postgresql://cloudsaver:cloudsaver_password@localhost:5432/cloudsaver_db
        echo SECRET_KEY=cloudsaver-secret-key-change-in-production-12345678
        echo.
        echo # NVIDIA AI API
        echo NVIDIA_API_KEY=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
    ) > .env
)

echo.
echo ✅ NVIDIA API Key has been added to backend/.env
echo.
echo Next steps:
echo 1. If backend is running, restart it
echo 2. Test at: http://localhost:8000/api/ai-insights/status
echo.
echo Your NVIDIA AI features are now enabled! 🎮
pause
