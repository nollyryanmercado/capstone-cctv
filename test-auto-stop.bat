@echo off
echo ========================================
echo GuardianEye Auto-Stop Test Script
echo ========================================
echo.
echo This script will help you test the auto-stop recording feature.
echo.
echo PREREQUISITES:
echo 1. All services must be running (run start-all.bat first)
echo 2. Camera page must be open and streaming
echo 3. Monitor page must be open and connected
echo.
pause
echo.
echo ========================================
echo TEST PROCEDURE
echo ========================================
echo.
echo Step 1: Enable Auto-Recording
echo   - In monitor page, check "Record when any person detected"
echo.
pause
echo.
echo Step 2: Trigger Recording
echo   - Stand in front of camera
echo   - Wait for indicator to show "Recording" (red)
echo   - Verify detection feed shows "Person detected"
echo.
pause
echo.
echo Step 3: Leave Frame
echo   - Step out of camera view
echo   - Recording should continue (grace period)
echo.
pause
echo.
echo Step 4: Wait 10 Seconds
echo   - Starting countdown...
echo.
timeout /t 10 /nobreak
echo.
echo   - Recording should have stopped by now!
echo   - Check system log for "No detections for 10 seconds, stopping recording"
echo   - Check system log for "Uploading recording to server..."
echo.
pause
echo.
echo Step 5: Verify Upload
echo   - Check system log for "Recording saved on server: cctv-recording-..."
echo   - Click "Manage Recordings" button
echo   - Verify new recording appears in list
echo.
pause
echo.
echo ========================================
echo TEST TIMER RESET
echo ========================================
echo.
echo Step 1: Start Recording
echo   - Stand in front of camera
echo   - Wait for recording to start
echo.
pause
echo.
echo Step 2: Leave and Return
echo   - Leave frame
echo   - Wait 5 seconds
echo.
timeout /t 5 /nobreak
echo.
echo   - Now return to frame quickly!
echo   - Timer should reset
echo   - Recording should continue
echo.
pause
echo.
echo Step 3: Leave Again
echo   - Leave frame again
echo   - Wait 10 seconds
echo.
timeout /t 10 /nobreak
echo.
echo   - Recording should stop now!
echo.
pause
echo.
echo ========================================
echo TEST RESULTS
echo ========================================
echo.
echo Did the following work correctly?
echo.
echo [ ] Recording started when person detected
echo [ ] Recording continued while person present
echo [ ] Recording stopped after 10 seconds of no detections
echo [ ] Timer reset when person returned
echo [ ] Upload to server succeeded
echo [ ] Recording visible in manager
echo.
echo If all boxes can be checked, the auto-stop feature is working perfectly!
echo.
echo ========================================
echo TROUBLESHOOTING
echo ========================================
echo.
echo If something didn't work:
echo.
echo 1. Check browser console (F12) for errors
echo 2. Check server console for errors
echo 3. Verify detection is working (detection feed shows entries)
echo 4. Ensure person completely left frame
echo 5. Wait full 10 seconds
echo 6. Refresh page and try again
echo.
echo For more help, see:
echo - COMPLETE_SYSTEM_GUIDE.md
echo - TESTING_AUTO_FEATURES.md
echo - TROUBLESHOOTING_WEBRTC.md
echo.
pause
