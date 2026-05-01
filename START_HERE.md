# 🚀 START HERE - Complete Setup Guide

## The Problem You're Having

You're opening the HTML files **directly** by double-clicking them. This doesn't work because:
- Browser sees `file:///C:/Users/...` 
- Camera access is **BLOCKED** on file:// protocol
- You get error: "getUserMedia is not supported"

## The Solution (3 Easy Steps)

### Step 1: Start the Server

Double-click: **`start-all.bat`**

Or manually:
```bash
cd api
uvicorn main:app --host 0.0.0.0 --port 8080 --reload
```

Wait for:
```
INFO:     Uvicorn running on http://0.0.0.0:8080
```

### Step 2: Test the Server

Double-click: **`open-test.bat`**

This opens: `http://localhost:8080/web/test.html`

Click "Test Camera" button:
- ✅ If it works → Continue to Step 3
- ❌ If it fails → See troubleshooting below

### Step 3: Open Camera & Monitor

**For Camera:**
Double-click: **`open-camera.bat`**

**For Monitor:**
Double-click: **`open-monitor.bat`**

## What Each Batch File Does

| File | What It Does |
|------|--------------|
| `start-all.bat` | Starts the API server |
| `open-test.bat` | Opens test page in browser |
| `open-camera.bat` | Opens camera page in browser |
| `open-monitor.bat` | Opens monitor page in browser |

## ⚠️ IMPORTANT RULES

### ✅ DO:
- Use the batch files to open pages
- Or type URLs in browser: `http://localhost:8080/web/...`
- Make sure server is running first

### ❌ DON'T:
- Double-click HTML files in file explorer
- Open files directly (file:// protocol)
- Use IP address (192.168.x.x) for camera pages

## Complete Workflow

```
1. Double-click: start-all.bat
   └─► Server starts

2. Double-click: open-test.bat
   └─► Browser opens test page
   └─► Click "Test Camera"
   └─► Should say "✅ Camera access works!"

3. Double-click: open-camera.bat
   └─► Browser opens camera page
   └─► Click "Start Camera"
   └─► Allow camera/mic access
   └─► Should show your webcam

4. Double-click: open-monitor.bat (in new tab)
   └─► Browser opens monitor page
   └─► Click "Connect"
   └─► Should show camera video with detection
```

## Troubleshooting

### "This site can't be reached"
**Problem**: Server is not running
**Fix**: Run `start-all.bat` first

### "getUserMedia is not supported"
**Problem**: You're opening file directly (file:// protocol)
**Fix**: Use the batch files or type `http://localhost:8080/web/...` in browser

### "Camera access denied"
**Problem**: You denied permission or browser blocked it
**Fix**: 
1. Click the camera icon in address bar
2. Allow camera and microphone
3. Refresh page

### "404 Not Found"
**Problem**: Wrong URL or server not serving web files
**Fix**: Make sure you're using `http://localhost:8080/web/...`

## Manual URLs (if batch files don't work)

Copy and paste these into your browser address bar:

**Test Page:**
```
http://localhost:8080/web/test.html
```

**Camera Page:**
```
http://localhost:8080/web/camera.html
```

**Monitor Page:**
```
http://localhost:8080/web/p2p_monitor.html
```

## Still Not Working?

1. **Check server is running:**
   - Look for terminal window with "Uvicorn running"
   - Should see no errors

2. **Check browser console (F12):**
   - Look for error messages
   - Share the errors if you need help

3. **Try different browser:**
   - Chrome (recommended)
   - Edge
   - Firefox

4. **Check URL in address bar:**
   - Should start with `http://localhost:8080/`
   - NOT `file:///`

## Summary

**The key point**: You MUST access pages through the web server (`http://localhost:8080/web/...`), not by opening HTML files directly!

Use the batch files - they do this automatically! 🎯
