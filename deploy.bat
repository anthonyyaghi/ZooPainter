@echo off
echo Checking for Docker...
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Docker is not installed or not in your PATH.
    echo Please install Docker Desktop: https://www.docker.com/products/docker-desktop/
    pause
    exit /b
)

echo Building and starting ZooPainter...
docker-compose up --build -d

echo.
echo App is running! Opening browser...
timeout /t 5 >nul
start http://localhost:8000

echo.
echo To stop the app, run: docker-compose down
pause
