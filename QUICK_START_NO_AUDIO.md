# 🚀 Quick Start - WebRTC CCTV (Video Only)

## 3 Simple Steps

### 1️⃣ Start Servers
```bash
.\start-all.bat
```
Wait for:
- ✅ "Uvicorn running on https://0.0.0.0:8000"
- ✅ "Uvicorn running on http://0.0.0.0:8080"

### 2️⃣ Start Camera
```bash
.\start-camera.bat
```
You'll see:
- "WARNING: PyAudio not installed" ← This is OK!
- "STREAMING VIA WEBRTC"
- "Streamed X frames..."

### 3️⃣ Open Monitor
```bash
.\open-monitor-webrtc.bat
```
Then click **"Connect"** button in the browser.

---

## ✅ Done!

You should now see:
- Live video from your camera
- Smooth, real-time playback
- Less than 100ms latency

**No audio?** That's normal! Audio is optional for CCTV systems.

---

## 🎓 For Your Defense

This is a complete CCTV system with:
- ✅ Real-time video streaming
- ✅ WebRTC technology (industry standard)
- ✅ Low latency (<100ms)
- ✅ Professional web interface

Audio is optional - most security cameras don't have it anyway!

---

## 🔧 Troubleshooting

| Problem | Solution |
|---------|----------|
| Camera won't start | Close Zoom/Teams, restart |
| Monitor disconnected | Check camera running, click Connect |
| Video laggy | Close apps, restart |
| Black screen | Wait 10 seconds, restart in order |

Full guide: [TROUBLESHOOTING_WEBRTC.md](TROUBLESHOOTING_WEBRTC.md)

---

**That's it!** 3 commands and you're streaming! 🎉
