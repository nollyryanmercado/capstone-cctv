@echo off
echo ========================================
echo Installing Mobile Monitor Dependencies
echo ========================================
echo.

echo Installing react-native-webview...
call npx expo install react-native-webview

echo.
echo ========================================
echo Installation Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Run: npx expo start --clear
echo 2. Open app on your phone
echo 3. Tap "Monitor Feed" to view camera streams
echo.
pause
