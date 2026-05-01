# GuardianEye CCTV System - Current Status

**Last Updated:** April 26, 2026  
**Status:** ✅ FULLY OPERATIONAL

---

## System Overview

This is a **Proof of Concept (POC)** facial recognition and CCTV monitoring system for a school assignment. The system uses WebRTC for real-time video streaming, YOLO for person detection, and MediaPipe for face recognition.

---

## Architecture

### Three-Server Setup

1. **API Server** (Port 8080)
   - FastAPI backend
   - Face recognition processing
   - YOLO object detection
   - WebRTC signaling
   - WebSocket for detection results

2. **HTTPS Server** (Port 8000)
   - Serves web interface for browsers
   - SSL/TLS enabled
   - Camera page: `https://192.168.1.9:8000/web/`
   - Monitor page: `https://192.168.1.9:8000/web/monitor.html`

3. **HTTP Server** (Port 8888)
   - Simple static file server for mobile
   - No SSL (avoids certificate issues on mobile)
   - Monitor page: `http://192.168.1.9:8888/monitor.html`

---

## Key Features

### ✅ Implemented Features

1. **WebRTC Video Streaming**
   - Peer-to-peer video streaming
   - **Audio support with volume control** 🔊
   - Multiple monitors can connect simultaneously
   - Low latency real-time video

2. **Full-Body Person Detection**
   - YOLO v3-tiny for person detection
   - Detects entire human body (not just faces)
   - Confidence threshold: 30%
   - Non-Maximum Suppression to remove duplicates

3. **Face Recognition**
   - MediaPipe-based face detection
   - Full-frame face recognition (runs on entire frame first)
   - Matches detected faces to person bounding boxes
   - Displays person's name on their full-body box

4. **Object Tracking**
   - Centroid-based tracker
   - Tracks up to 8 objects simultaneously
   - Maintains track IDs across frames
   - Activity detection (standing, walking, running)

5. **Multi-Monitor Support**
   - Camera can stream to unlimited monitors
   - Each monitor gets independent WebRTC connection
   - Automatic cleanup when monitors disconnect

6. **Mobile App Integration**
   - React Native Expo app
   - Embedded WebView monitor
   - Uses HTTP server (port 8888) to avoid SSL issues

7. **Auto Recording** 🎥
   - Record when registered person detected
   - Record when any person detected
   - Manual recording control
   - Automatic file download (.webm format)

---

## System Components

### Backend (Python)

- **`api/main.py`** - FastAPI application entry point
- **`api/services/cctv_processor.py`** - Main detection logic
  - YOLO person detection
  - Face recognition integration
  - Object tracking
  - Activity detection
- **`api/routes/webrtc_p2p.py`** - WebRTC signaling and detection endpoint
- **`api/services/mediapipe_face_recognition.py`** - Face recognition service

### Frontend (Web)

- **`web/index.html`** - Camera page (sends video via WebRTC)
- **`web/monitor.html`** - Monitor page (receives video and shows detections)

### Mobile App (React Native)

- **`components/WebRTCMonitorView.tsx`** - Embedded monitor component
- **`App.tsx`** - Main app with monitor menu option

---

## Detection Pipeline

```
1. Camera captures video → WebRTC stream to monitor
2. Monitor captures frames (every 500ms) → sends to API
3. API processes frame:
   ├─ YOLO detects persons (full body)
   ├─ Face detection as fallback
   ├─ Full-frame face recognition
   ├─ Match faces to person boxes
   └─ Track objects with centroid tracker
4. API returns JSON results → Monitor draws bounding boxes
```

---

## Known Limitations

1. **Windows Unicode Issue** - Fixed by using ASCII characters only in print statements
2. **Detection Accuracy** - YOLO confidence threshold lowered to 30% for better detection
3. **Stationary Objects** - Tracker keeps objects for 50 frames even when stationary
4. **Mobile SSL** - Mobile uses HTTP (port 8888) instead of HTTPS to avoid certificate issues

---

## Recent Fixes

### ✅ OCR Removal (Latest)
- Removed OCR integration from `cctv_processor.py`
- Cleaned up unused `self.enable_ocr` and `self.ocr_service` references
- System now runs without OCR dependencies

### ✅ Unicode Bug Fix
- Replaced all Unicode characters (✓, ✗, ⚠) with ASCII ([OK], [FAIL], [WARN])
- Fixed `UnicodeEncodeError` on Windows
- System now initializes successfully

### ✅ Full-Frame Face Recognition
- Face recognition runs on entire frame first
- Matches detected faces to person bounding boxes
- More accurate identification

### ✅ Multi-Monitor Support
- Camera uses `Map<peerId, RTCPeerConnection>`
- Supports unlimited simultaneous monitors
- Automatic connection cleanup

---

## How to Start

### Quick Start (All Services)

```bash
start-all.bat
```

This starts:
1. API Server (port 8080)
2. HTTPS Server (port 8000)
3. HTTP Server (port 8888)
4. Expo Dev Server (for mobile app)

### Access URLs

**Browser:**
- Camera: `https://192.168.1.9:8000/web/`
- Monitor: `https://192.168.1.9:8000/web/monitor.html`

**Mobile App:**
- Monitor: `http://192.168.1.9:8888/monitor.html` (embedded in app)

---

## Configuration

### API Endpoint
- Default: `http://192.168.1.9:8080`
- Change in monitor.html: `document.getElementById('cfg-endpoint').value`

### Detection Settings
- Frame capture interval: 500ms
- YOLO confidence: 30%
- Max tracked objects: 8
- Max disappeared frames: 50

---

## File Structure

```
.
├── api/
│   ├── main.py                          # FastAPI app
│   ├── routes/
│   │   └── webrtc_p2p.py               # WebRTC signaling
│   └── services/
│       ├── cctv_processor.py           # Main detection logic
│       └── mediapipe_face_recognition.py
├── web/
│   ├── index.html                       # Camera page
│   └── monitor.html                     # Monitor page
├── components/
│   └── WebRTCMonitorView.tsx           # Mobile monitor
├── start-all.bat                        # Start all services
├── start_http_server.py                 # HTTP server (port 8888)
└── start_server.py                      # HTTPS server (port 8000)
```

---

## Troubleshooting

### No Detection
- Check if YOLO weights exist: `api/yolov3-tiny.weights`
- Check console for "[OK] YOLO MODEL LOADED SUCCESSFULLY!"
- Lower confidence threshold if needed

### Mobile Can't Connect
- Ensure HTTP server is running on port 8888
- Check IP address matches your network (192.168.1.9)
- Try accessing `http://192.168.1.9:8888/monitor.html` in phone browser

### WebRTC Connection Failed
- Check if API server is running on port 8080
- Verify WebSocket connection in browser console
- Ensure camera and monitor are on same network

---

## Next Steps (If Needed)

1. ✅ System is fully functional for POC
2. ✅ All requested features implemented
3. ✅ OCR removed as requested
4. ✅ Unicode bug fixed

**System is ready for demonstration!**

---

## Technical Notes

- **Language:** Python 3.x, TypeScript/React Native
- **Frameworks:** FastAPI, React Native Expo
- **ML Models:** YOLO v3-tiny, MediaPipe Face Mesh
- **Video:** WebRTC (peer-to-peer)
- **Detection:** OpenCV, NumPy, SciPy

---

**Status:** ✅ All systems operational. Ready for use.
