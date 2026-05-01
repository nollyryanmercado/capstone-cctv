@echo off
echo ========================================
echo   Installing OCR Dependencies
echo ========================================
echo.

echo Step 1: Installing Python package...
pip install pytesseract

echo.
echo Step 2: Installing Tesseract OCR Engine...
echo ========================================
echo.

REM Check if Tesseract is already installed
where tesseract >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo Tesseract is already installed!
    tesseract --version
    goto :done
)

REM Check if winget is available (Windows 10/11)
where winget >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo Installing Tesseract via winget...
    winget install --id UB-Mannheim.TesseractOCR --silent --accept-package-agreements --accept-source-agreements
    
    REM Add to PATH
    setx PATH "%PATH%;C:\Program Files\Tesseract-OCR" /M
    
    echo.
    echo Tesseract installed successfully!
    goto :done
)

REM If winget not available, use chocolatey
where choco >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo Installing Tesseract via Chocolatey...
    choco install tesseract -y
    goto :done
)

REM Manual installation fallback
echo.
echo Automatic installation not available.
echo.
echo Please install manually:
echo 1. Download from: https://github.com/UB-Mannheim/tesseract/wiki
echo 2. Run the installer (tesseract-ocr-w64-setup-5.x.x.exe)
echo 3. Use default installation path
echo.
echo Press any key to open download page...
pause
start https://digi.bib.uni-mannheim.de/tesseract/tesseract-ocr-w64-setup-5.3.3.20231005.exe
echo.
echo After installation, run this script again to verify.
pause
exit /b 1

:done
echo.
echo ========================================
echo   Installation Complete!
echo ========================================
echo.
echo Verifying installation...
tesseract --version
echo.
echo OCR is ready to use!
echo Restart your API server to enable OCR.
echo.
pause
