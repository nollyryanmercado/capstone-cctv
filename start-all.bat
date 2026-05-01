@echo off

start "API Server" cmd /k "py -m uvicorn api.main:app --host 0.0.0.0 --port 8080 --reload"

start "Dual Web Server" cmd /k "python start_dual_server.py"

start "Expo Dev Server" cmd /k "npx expo start"

echo.
echo ========================================
echo   Services Started!
echo ========================================
echo.
echo 1. API Server: Running on port 8080
echo 2. HTTPS Server: Running on port 8000
echo 3. HTTP Server: Running on port 8001
echo 4. Expo Dev Server: Running (for phone camera)
echo.
echo ========================================
echo   Access URLs
echo ========================================
echo.
echo Camera + Monitor (HTTPS):
echo   https://192.168.1.9:8000/web/
echo   https://192.168.1.9:8000/web/monitor.html
echo.
echo Recordings Manager (HTTP):
echo   http://192.168.1.9:8001/web/recordings-manager.html
echo.
echo Note: Accept the self-signed certificate warning for HTTPS
echo.
