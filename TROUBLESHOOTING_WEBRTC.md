# WebRTC Troubleshooting Guide

## Common Issues and Solutions

### 1. PyAudio Installation Fails ❌

**Error Message:**
```
error: Microsoft Visual C++ 14.0 or greater is required
```

**Solutions:**

#### Option A: Use Pre-built Wheel (Easiest)
1. Download from: https://www.lfd.uci.edu/~gohlke/pythonlibs/#pyaudio
2. Choose the right version for your Python (e.g., `PyAudio-0.2.13-cp312-cp312-win_amd64.whl`)
3. Install: `pip install PyAudio-0.2.13-cp312-cp312-win_amd64.whl`

#### Option B: Install Build Tools
1. Download: https://visualstudio.microsoft.com/visual-cpp-build-tools/
2. Install "Desktop development with C++"
3. Restart computer
4. Run `install-audio.bat` again

#### Option C: Continue Without Audio
- Video will work perfectly without audio
- Just skip the `install-audio.bat` step
- Continue with `start-all.bat`

---

### 2. Camera App Won't Start ❌

**Error Message:**
```
Failed to open camera 0
```

**Solutions:**

1. **Close other apps using camera:**
   - Zoom, Teams, Skype
   - Other video conferencing apps
   - Browser tabs with camera access

2. **Check camera permissions:**
   - Windows Settings → Privacy → Camera
   - Allow desktop apps to access camera

3. **Try different camera index:**
   - Edit `server_app/main.py`
   - Change `camera_index = 0` to `camera_index = 1`

4. **Restart computer:**
   - Sometimes camera gets stuck
   - Restart fixes most camera issues

---

### 3. Monitor Shows "Disconnected" ❌

**Symptoms:**
- Red dot in top bar
- "Disconnected" status
- No video showing

**Solutions:**

1. **Check if camera app is running:**
   ```bash
   # Should see "STREAMING VIA WEBRTC"
   # Should see "Streamed X frames..."
   ```

2. **Check if API server is running:**
   ```bash
   # Should see "Uvicorn running on http://0.0.0.0:8080"
   ```

3. **Click "Connect" button:**
   - Sometimes connection doesn't auto-start
   - Click the blue "Connect" button

4. **Refresh the page:**
   - Press F5 or Ctrl+R
   - Try clicking "Connect" again

5. **Check browser console:**
   - Press F12
   - Look for error messages
   - Share errors if asking for help

---

### 4. Video is Laggy/Stuttering ❌

**Symptoms:**
- Video freezes
- Choppy playback
- High latency

**Solutions:**

1. **Close unnecessary applications:**
   - Close Chrome tabs
   - Close other video apps
   - Free up CPU/memory

2. **Check CPU usage:**
   - Open Task Manager (Ctrl+Shift+Esc)
   - If CPU > 90%, close apps
   - Camera processing is CPU-intensive

3. **Reduce video quality:**
   - Edit `server_app/main.py`
   - Change `cv2.IMWRITE_JPEG_QUALITY, 85` to `75`
   - Lower quality = less CPU

4. **Check network:**
   - If using WiFi, try Ethernet
   - Close downloads/uploads
   - Check network speed

5. **Restart everything:**
   ```bash
   # Close all terminals
   # Run again:
   start-all.bat
   start-camera.bat
   open-monitor-webrtc.bat
   ```

---

### 5. No Audio ❌

**Symptoms:**
- Video works
- No sound
- "Audio capture disabled" message

**Solutions:**

1. **Check if PyAudio is installed:**
   ```bash
   pip list | findstr PyAudio
   # Should show: PyAudio 0.2.13
   ```

2. **Install PyAudio:**
   ```bash
   install-audio.bat
   ```

3. **Check microphone permissions:**
   - Windows Settings → Privacy → Microphone
   - Allow desktop apps to access microphone

4. **Check microphone is working:**
   - Windows Settings → Sound → Input
   - Test your microphone
   - Speak and see if bar moves

5. **Check browser audio:**
   - Click speaker icon on video player
   - Make sure not muted
   - Increase volume

6. **Try different microphone:**
   - If you have multiple mics
   - Unplug USB mics
   - Use built-in mic

---

### 6. WebRTC Connection Fails ❌

**Error in Browser Console:**
```
Failed to set remote description
ICE connection failed
```

**Solutions:**

1. **Check firewall:**
   - Windows Firewall might block WebRTC
   - Allow Python and uvicorn through firewall
   - Try temporarily disabling firewall

2. **Check STUN server:**
   - Default: stun.l.google.com:19302
   - Should work in most cases
   - Check internet connection

3. **Try different browser:**
   - Chrome (recommended)
   - Firefox
   - Edge
   - Safari (Mac only)

4. **Check HTTPS certificate:**
   - Browser might block self-signed cert
   - Click "Advanced" → "Proceed anyway"
   - Accept the certificate warning

5. **Restart API server:**
   - Close API server terminal
   - Run `start-all.bat` again
   - Wait for "Uvicorn running" message

---

### 7. Port Already in Use ❌

**Error Message:**
```
[Errno 10048] Only one usage of each socket address is normally permitted
```

**Solutions:**

1. **Close existing servers:**
   - Close all terminal windows
   - Check Task Manager for Python processes
   - Kill any uvicorn processes

2. **Find what's using the port:**
   ```bash
   netstat -ano | findstr :8080
   # Shows process ID (PID)
   taskkill /PID <PID> /F
   ```

3. **Change port (if needed):**
   - Edit `api/main.py`
   - Change port 8080 to 8081
   - Update all references

---

### 8. Black Screen in Monitor ❌

**Symptoms:**
- Monitor connects
- Shows "Connected"
- But video is black

**Solutions:**

1. **Check camera app output:**
   - Should see "Streamed X frames..."
   - If not, camera isn't sending

2. **Check API server logs:**
   - Look for "Received X video frames"
   - If not, WebSocket not working

3. **Wait a few seconds:**
   - WebRTC takes time to establish
   - Wait 5-10 seconds after connecting

4. **Check browser console:**
   - Press F12
   - Look for "Received video track"
   - If not, WebRTC not receiving

5. **Restart in order:**
   ```bash
   # 1. Start servers
   start-all.bat
   
   # 2. Wait for servers to start
   # (Wait 5 seconds)
   
   # 3. Start camera
   start-camera.bat
   
   # 4. Wait for camera to connect
   # (Wait 5 seconds)
   
   # 5. Open monitor
   open-monitor-webrtc.bat
   
   # 6. Click Connect
   ```

---

### 9. "Module not found" Errors ❌

**Error Message:**
```
ModuleNotFoundError: No module named 'aiortc'
```

**Solutions:**

1. **Install requirements:**
   ```bash
   cd api
   pip install -r requirements.txt
   ```

2. **Check Python version:**
   ```bash
   python --version
   # Should be 3.8 or higher
   ```

3. **Use virtual environment:**
   ```bash
   python -m venv venv
   venv\Scripts\activate
   pip install -r api/requirements.txt
   ```

---

### 10. Fullscreen Not Working ❌

**Symptoms:**
- Click fullscreen button
- Nothing happens

**Solutions:**

1. **Try keyboard shortcut:**
   - Press F11 (browser fullscreen)
   - Or double-click video

2. **Check browser permissions:**
   - Some browsers block fullscreen
   - Allow fullscreen in browser settings

3. **Try different browser:**
   - Chrome usually works best
   - Firefox also good

---

## Diagnostic Checklist

Use this to diagnose issues:

```
□ Servers running?
  □ Port 8000 (web server)
  □ Port 8080 (API server)

□ Camera app running?
  □ Shows "STREAMING VIA WEBRTC"
  □ Shows "Streamed X frames..."

□ Monitor page loaded?
  □ Opens in browser
  □ Shows UI correctly

□ Connection established?
  □ Clicked "Connect" button
  □ Shows "Connected" status
  □ Green dot in top bar

□ Video playing?
  □ See video in player
  □ Video is smooth
  □ Not black screen

□ Audio working? (optional)
  □ PyAudio installed
  □ Hear sound
  □ Audio synchronized with video
```

---

## Getting Help

If you're still stuck:

1. **Check logs:**
   - Camera app terminal output
   - API server terminal output
   - Browser console (F12)

2. **Take screenshots:**
   - Error messages
   - Terminal output
   - Browser console

3. **Note what you tried:**
   - List all solutions attempted
   - What changed (if anything)

4. **System info:**
   - Windows version
   - Python version (`python --version`)
   - Browser version

---

## Quick Fixes Summary

| Problem | Quick Fix |
|---------|-----------|
| PyAudio fails | Skip it, video works without audio |
| Camera won't start | Close Zoom/Teams, restart |
| Monitor disconnected | Check camera app running, click Connect |
| Video laggy | Close apps, reduce quality |
| No audio | Install PyAudio, check mic permissions |
| WebRTC fails | Check firewall, try different browser |
| Port in use | Close all terminals, restart |
| Black screen | Wait 10 seconds, restart in order |
| Module not found | `pip install -r api/requirements.txt` |
| Fullscreen broken | Press F11 or try different browser |

---

## Prevention Tips

To avoid issues:

1. **Always start in order:**
   - Servers first
   - Camera second
   - Monitor last

2. **Wait between steps:**
   - Give servers time to start
   - Give camera time to connect

3. **Close properly:**
   - Use Ctrl+C to stop
   - Don't just close windows

4. **Test before demo:**
   - Run through everything
   - Make sure it all works

5. **Have backup plan:**
   - Know how to restart quickly
   - Have old WebSocket version ready

---

## Still Not Working?

If nothing works:

1. **Use old WebSocket version:**
   - Open `web/monitor.html` instead
   - No audio, but video works
   - More stable, less complex

2. **Restart computer:**
   - Fixes most weird issues
   - Fresh start

3. **Reinstall dependencies:**
   ```bash
   pip uninstall -r api/requirements.txt -y
   pip install -r api/requirements.txt
   ```

---

**Remember:** The system works! If you're having issues, it's usually:
- Something not started in right order
- Port conflict
- Firewall blocking
- Missing dependency

Follow this guide step by step and you'll get it working! 💪
