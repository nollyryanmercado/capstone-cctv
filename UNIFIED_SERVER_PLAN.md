# Unified Server Plan

## Goal
Merge everything into ONE server on port 8000 that does:
1. ✅ Captures laptop camera
2. ✅ Runs face detection/recognition
3. ✅ Serves web pages (monitor.html)
4. ✅ WebSocket for real-time streaming
5. ✅ HTTPS support

## Current Setup (2 servers)
- **server_app (port 8000)**: Camera capture → sends to API
- **api (port 8080)**: Detection, auth, WebSocket

## New Setup (1 server)
- **server_app (port 8000)**: Everything!
  - Camera capture (local)
  - Detection processing (integrated)
  - Web page serving
  - WebSocket streaming
  - HTTPS

## Implementation Steps

### 1. Copy API modules to server_app
```
server_app/
  ├── main.py (unified server)
  ├── services/
  │   ├── cctv_processor.py
  │   ├── face_recognition_service.py
  │   └── mediapipe_face_recognition.py
  ├── routes/
  │   └── websocket_recognition.py
  └── web/ (static files)
```

### 2. Modify server_app/main.py
- Keep camera capture logic
- Add FastAPI app
- Add WebSocket endpoints
- Add static file serving
- Integrate detection directly (no network call)

### 3. Update monitor.html
- Change endpoint to port 8000
- Auto-detect from window.location

## Benefits
- ✅ Simpler architecture
- ✅ No network overhead between camera and detection
- ✅ Faster processing
- ✅ One server to manage
- ✅ Perfect for POC/school project

## Status
Ready to implement!
