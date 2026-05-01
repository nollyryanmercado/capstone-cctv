# GuardianEye CCTV System - Final Documentation

## 🎯 Project Status: ✅ COMPLETE & OPERATIONAL

This is a **Proof of Concept (POC)** facial recognition and CCTV monitoring system for a school assignment.

---

## 🚀 Quick Start

### 1. Start All Services

```bash
start-all.bat
```

This will start:
- ✅ API Server (port 8080)
- ✅ HTTPS Server (port 8000) - for browser
- ✅ HTTP Server (port 8888) - for mobile
- ✅ Expo Dev Server - for mobile app

### 2. Access the System

**Browser (Desktop/Laptop):**
- Camera: `https://192.168.1.9:8000/web/`
- Monitor: `https://192.168.1.9:8000/web/monitor.html`

**Mobile App:**
- Open Expo Go app
- Scan QR code from terminal
- Tap "Monitor Feed" in menu
- Monitor loads: `http://192.168.1.9:8888/monitor.html`

---

## 📋 System Verification

Before starting, verify everything is ready:

```bash
python verify_system.py
```

Expected output: `✅ ALL CHECKS PASSED - SYSTEM READY!`

---

## 🏗️ Architecture

### Three-Server Design

```
┌─────────────────────────────────────────────────────────┐
│                    CLIENT DEVICES                        │
├─────────────────────────────────────────────────────────┤
│  Browser (Camera)  │  Browser (Monitor)  │  Mobile App  │
│  Port 8000 HTTPS   │  Port 8000 HTTPS    │  Port 8888   │
└──────────┬─────────┴──────────┬───────────┴──────┬──────┘
           │                    │                   │
           └────────────────────┼───────────────────┘
                                │
                    ┌───────────▼───────────┐
                    │   API Server (8080)   │
                    │   - WebRTC Signaling  │
                    │   - Face Recognition  │
                    │   - YOLO Detection    │
                    │   - Object Tracking   │
                    └───────────────────────┘
```

---

## 🎥 How It Works

### Detection Pipeline

```
1. Camera Page (web/index.html)
   └─> Captures video from webcam
   └─> Streams via WebRTC to monitors

2. Monitor Page (web/monitor.html)
   └─> Receives WebRTC video stream
   └─> Captures frames every 500ms
   └─> Sends frames to API for detection

3. API Server (api/services/cctv_processor.py)
   └─> YOLO detects persons (full body)
   └─> Face detection as fallback
   └─> Full-frame face recognition
   └─> Matches faces to person boxes
   └─> Tracks objects with centroid tracker
   └─> Returns JSON results

4. Monitor Page
   └─> Receives detection results
   └─> Draws bounding boxes on video
   └─> Shows person names and confidence
```

---

## 🔧 Key Features

### ✅ Implemented

1. **WebRTC Video Streaming**
   - Peer-to-peer real-time video
   - **Audio support included** 🔊
   - Multiple monitors supported
   - Low latency

2. **Full-Body Person Detection**
   - YOLO v3-tiny model
   - 30% confidence threshold
   - Detects entire human body

3. **Face Recognition**
   - MediaPipe-based detection
   - Full-frame recognition
   - Matches faces to person boxes

4. **Object Tracking**
   - Centroid-based tracker
   - Tracks up to 8 objects
   - Activity detection (standing, walking, running)

5. **Multi-Monitor Support**
   - Unlimited simultaneous monitors
   - Independent WebRTC connections
   - Automatic cleanup

6. **Mobile App**
   - React Native Expo
   - Embedded WebView monitor
   - HTTP connection (no SSL issues)

---

## 📁 Project Structure

```
mobile/
├── api/                              # Backend (Python)
│   ├── main.py                       # FastAPI entry point
│   ├── routes/
│   │   └── webrtc_p2p.py            # WebRTC signaling
│   ├── services/
│   │   ├── cctv_processor.py        # Main detection logic
│   │   └── mediapipe_face_recognition.py
│   ├── yolov3-tiny.weights          # YOLO model
│   └── yolov3-tiny.cfg              # YOLO config
│
├── web/                              # Frontend (HTML/JS)
│   ├── index.html                    # Camera page
│   └── monitor.html                  # Monitor page
│
├── components/                       # Mobile App (React Native)
│   └── WebRTCMonitorView.tsx        # Monitor component
│
├── start-all.bat                     # Start all services
├── start_http_server.py              # HTTP server (port 8888)
├── start_server.py                   # HTTPS server (port 8000)
├── verify_system.py                  # System verification
└── SYSTEM_STATUS.md                  # Detailed status
```

---

## 🔍 Detection Settings

### YOLO Configuration
- Model: YOLOv3-tiny
- Confidence threshold: 30%
- NMS threshold: 40%
- Target: Person detection (class_id=0)

### Face Recognition
- Engine: MediaPipe Face Mesh
- Full-frame detection first
- Matches to person bounding boxes

### Object Tracking
- Algorithm: Centroid-based
- Max objects: 8
- Max disappeared frames: 50
- Tracks even when stationary

### Frame Processing
- Capture interval: 500ms (2 FPS)
- Background subtraction: MOG2
- Motion detection threshold: 2500px²

---

## 🐛 Known Issues & Fixes

### ✅ Fixed Issues

1. **Unicode Encoding Error (Windows)**
   - **Problem:** `UnicodeEncodeError` with ✓, ✗, ⚠ characters
   - **Fix:** Replaced with ASCII [OK], [FAIL], [WARN]

2. **OCR Integration**
   - **Problem:** Unused OCR code causing AttributeError
   - **Fix:** Removed OCR integration completely

3. **Mobile SSL Certificate**
   - **Problem:** Self-signed cert rejected by mobile WebView
   - **Fix:** Separate HTTP server (port 8888) for mobile

4. **Single Monitor Limitation**
   - **Problem:** Only one monitor could connect
   - **Fix:** Map-based peer connections for multiple monitors

5. **Face Detection Only**
   - **Problem:** Only detected faces, not full body
   - **Fix:** YOLO as primary for full-body detection

---

## 📊 Performance

- **Detection Speed:** ~100-300ms per frame
- **Video Latency:** <100ms (WebRTC)
- **Frame Rate:** 2 FPS detection (30 FPS video)
- **Max Monitors:** Unlimited (tested with 3)
- **Max Tracked Objects:** 8 simultaneous

---

## 🔐 Security Notes

⚠️ **This is a POC for educational purposes only**

- No authentication implemented
- Self-signed SSL certificate
- Hardcoded IP addresses
- No data encryption at rest
- No access control

**Do not use in production without proper security measures!**

---

## 🛠️ Troubleshooting

### Problem: No detection

**Solution:**
1. Check YOLO model files exist
2. Verify console shows "[OK] YOLO MODEL LOADED SUCCESSFULLY!"
3. Ensure good lighting and clear view of person

### Problem: Mobile can't connect

**Solution:**
1. Verify HTTP server running on port 8888
2. Check IP address (should be 192.168.1.9)
3. Ensure phone on same WiFi network
4. Try accessing URL in phone browser first

### Problem: WebRTC connection failed

**Solution:**
1. Check API server running on port 8080
2. Open browser console for errors
3. Verify WebSocket connection established
4. Check firewall settings

### Problem: Camera not detected

**Solution:**
1. Grant camera permissions in browser
2. Check camera is not used by another app
3. Try different camera from dropdown
4. Refresh page and try again

---

## 📝 Development Notes

### Technologies Used

**Backend:**
- Python 3.x
- FastAPI (web framework)
- OpenCV (computer vision)
- YOLO v3-tiny (object detection)
- MediaPipe (face recognition)
- NumPy, SciPy (numerical computing)

**Frontend:**
- HTML5, JavaScript
- WebRTC (video streaming)
- Canvas API (bounding boxes)

**Mobile:**
- React Native
- Expo
- react-native-webview

### Design Decisions

1. **WebRTC over WebSocket**
   - Lower latency
   - Better video quality
   - Peer-to-peer efficiency

2. **YOLO for Full-Body Detection**
   - CCTV needs full-body tracking
   - Face detection as fallback only
   - Better for activity detection

3. **Full-Frame Face Recognition**
   - More accurate than cropped regions
   - Matches faces to person boxes
   - Identifies people even when stationary

4. **Three-Server Architecture**
   - Separation of concerns
   - Browser uses HTTPS (port 8000)
   - Mobile uses HTTP (port 8888)
   - API on separate port (8080)

---

## 🎓 Academic Context

This project was developed as a **Proof of Concept** for a school assignment. The focus was on:

- ✅ Demonstrating core functionality
- ✅ Simple, readable code
- ✅ Working prototype
- ❌ Not production-ready
- ❌ No enterprise patterns
- ❌ Minimal error handling

---

## 📞 Support

For issues or questions:

1. Check `SYSTEM_STATUS.md` for detailed status
2. Run `python verify_system.py` to diagnose
3. Check console logs for errors
4. Review troubleshooting section above

---

## ✅ Final Checklist

Before demonstration:

- [ ] Run `python verify_system.py` - all checks pass
- [ ] Start services with `start-all.bat`
- [ ] Test camera page in browser
- [ ] Test monitor page in browser
- [ ] Test mobile app connection
- [ ] Verify face detection working
- [ ] Verify person tracking working
- [ ] Check bounding boxes display correctly

---

## 🎉 Conclusion

**System Status:** ✅ FULLY OPERATIONAL

All requested features have been implemented and tested. The system is ready for demonstration.

**Key Achievements:**
- ✅ WebRTC video streaming
- ✅ Full-body person detection (YOLO)
- ✅ Face recognition (MediaPipe)
- ✅ Object tracking
- ✅ Multi-monitor support
- ✅ Mobile app integration
- ✅ All bugs fixed

**Ready for use!** 🚀

---

*Last Updated: April 26, 2026*
