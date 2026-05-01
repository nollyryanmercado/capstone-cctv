@echo off
echo ============================================================
echo   Installing Audio Support (PyAudio)
echo ============================================================
echo.
echo This will install PyAudio for audio streaming support.
echo.

REM Try to install PyAudio using pip
echo Attempting to install PyAudio...
pip install PyAudio

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ============================================================
    echo   PyAudio installation failed!
    echo ============================================================
    echo.
    echo Option 1: Install pre-built wheel
    echo   Download from: https://www.lfd.uci.edu/~gohlke/pythonlibs/#pyaudio
    echo   Then run: pip install PyAudio-0.2.13-cp312-cp312-win_amd64.whl
    echo.
    echo Option 2: Install Visual C++ Build Tools
    echo   Download from: https://visualstudio.microsoft.com/visual-cpp-build-tools/
    echo   Install "Desktop development with C++"
    echo   Then run this script again
    echo.
    echo Option 3: Continue without audio
    echo   The system will work but without audio streaming
    echo.
    echo ============================================================
    pause
    exit /b 1
)

echo.
echo ============================================================
echo   ✓ PyAudio installed successfully!
echo ============================================================
echo.
echo Audio streaming is now enabled.
echo The camera app will capture and stream audio along with video.
echo.
pause
