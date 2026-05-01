# GuardianEye - Quick Start Guide

## 🚀 Start in 3 Steps

### Step 1: Verify System
```bash
python verify_system.py
```
✅ Should show: "ALL CHECKS PASSED - SYSTEM READY!"

### Step 2: Start Services
```bash
start-all.bat
```
Wait for all 4 windows to open:
- API Server (port 8080)
- HTTPS Server (port 8000)
- HTTP Server (port 8888)
- Expo Dev Server

### Step 3: Access System

**Browser:**
1. Open: `https://192.168.1.9:8000/web/`
2. Click "Start Camera"
3. Open new tab: `https://192.168.1.9:8000/web/monitor.html`
4. Click "Connect"

**Mobile:**
1. Open Expo Go app
2. Scan QR code from terminal
3. Tap "Monitor Feed" in menu

---

## 📱 Access URLs

| Device | Purpose | URL |
|--------|---------|-----|
| Browser | Camera | `https://192.168.1.9:8000/web/` |
| Browser | Monitor | `https://192.168.1.9:8000/web/monitor.html` |
| Mobile | Monitor | `http://192.168.1.9:8888/monitor.html` |
| API | Backend | `http://192.168.1.9:8080` |

---

## 🎯 What You Should See

### Camera Page
- Video feed from your webcam
- **Audio from your microphone** 🎤
- "Streaming to N monitor(s)" status
- Green connection indicator

### Monitor Page
- Live video feed
- **Live audio with volume control** 🔊
- Bounding boxes around detected persons
- Names and confidence scores
- Activity labels (standing, walking, etc.)
- **Intuitive detection feed** 📋
- **Auto recording feature** 🎥
- Separate system log for troubleshooting

---

## ⚠️ Common Issues

### "No cameras connected"
→ Start camera page first, then monitor

### "Waiting for camera feed..."
→ Check camera page is streaming (green dot)

### Mobile shows error
→ Ensure HTTP server running on port 8888

### No detection
→ Check console for "[OK] YOLO MODEL LOADED SUCCESSFULLY!"

---

## 🛑 Stop Services

Press `Ctrl+C` in each terminal window, or close all windows.

---

## 📚 More Info

- Full documentation: `README_FINAL.md`
- System status: `SYSTEM_STATUS.md`
- Troubleshooting: See README_FINAL.md

---

**Ready to go!** 🎉
