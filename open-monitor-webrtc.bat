@echo off
echo ============================================================
echo   Opening WebRTC Monitor
echo ============================================================
echo.
echo Opening browser to WebRTC monitor page...
echo.
echo Local:   https://localhost:8000/web/monitor_webrtc.html
echo Network: https://192.168.1.9:8000/web/monitor_webrtc.html
echo.
echo ============================================================

start https://192.168.1.9:8000/web/monitor_webrtc.html

echo.
echo Monitor page opened in browser.
echo.
echo Features:
echo   - WebRTC video + audio streaming
echo   - Low latency (real-time)
echo   - Smooth playback
echo   - Fullscreen mode
echo.
echo ============================================================
pause
