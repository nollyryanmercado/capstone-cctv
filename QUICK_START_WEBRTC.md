# Quick Start - WebRTC Camera Streaming

## 🚀 Start Everything

```bash
.\start-all.bat
```

## 📹 Camera Page (Laptop)

Open: `https://localhost:8000/web/`

1. Select camera
2. Click "Start Camera"
3. Allow permissions
4. Wait for "Registered as camera" ✅

## 📺 Monitor Page (Any Device)

Open: `https://192.168.1.9:8000/web/monitor.html`

- Video should appear automatically
- Check for "WebRTC connected!" ✅

## ✅ Success Indicators

**Camera Page:**
- Green dot = Connected
- Log shows: "Registered as camera"
- Log shows: "WebRTC: connected"

**Monitor Page:**
- Green dot = Connected  
- Log shows: "Registered as monitor"
- Log shows: "WebRTC connected!"
- Video playing

## ❌ Troubleshooting

**No video?**
1. Open camera page FIRST
2. Then open monitor page
3. Check both show "WebRTC connected"

**Still not working?**
1. Refresh both pages
2. Check API server is running (port 8080)
3. Check browser console for errors

## 🔧 Architecture

```
Camera (localhost:8000/web/)
    ↓
Signaling Server (192.168.1.9:8080)
    ↓
Monitor (192.168.1.9:8000/web/monitor.html)
```

Video streams **directly** peer-to-peer after connection!
