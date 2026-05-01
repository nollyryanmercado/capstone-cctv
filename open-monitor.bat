@echo off
echo Opening GuardianEye Monitor in browser...
echo.
echo Make sure the server is running first!
echo (Run start-all.bat or start the server manually)
echo.
timeout /t 2
start http://localhost:8080/web/p2p_monitor.html
