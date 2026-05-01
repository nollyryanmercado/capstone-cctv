# WebRTC CCTV System Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                     WEBRTC CCTV SYSTEM                          │
└─────────────────────────────────────────────────────────────────┘

┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│   CAMERA     │         │     API      │         │   MONITOR    │
│     APP      │────────▶│    SERVER    │────────▶│   (BROWSER)  │
│  (Python)    │ WebSocket│  (FastAPI)   │ WebRTC │   (WebRTC)   │
└──────────────┘         └──────────────┘         └──────────────┘
      │                         │                         │
      │                         │                         │
   Video +                  Broadcast                 Playback
   Audio                    Tracks                    Video + Audio
```

## Detailed Flow

### 1. Camera Capture (Python)
```
┌─────────────────────────────────────┐
│  server_app/main.py                 │
├─────────────────────────────────────┤
│  • OpenCV captures video frames     │
│  • PyAudio captures audio chunks    │
│  • Encodes video as JPEG            │
│  • Sends via WebSocket              │
│    - Video: raw JPEG bytes          │
│    - Audio: AUDIO: + PCM data       │
└─────────────────────────────────────┘
           │
           │ WebSocket Connection
           │ ws://localhost:8080/api/v1/ws/webrtc/camera
           ▼
```

### 2. API Server (FastAPI + aiortc)
```
┌─────────────────────────────────────┐
│  api/routes/webrtc_stream.py        │
├─────────────────────────────────────┤
│  • Receives frames via WebSocket    │
│  • Creates WebRTC tracks:           │
│    - BroadcastVideoTrack            │
│    - BroadcastAudioTrack            │
│  • Converts JPEG → VideoFrame       │
│  • Converts PCM → AudioFrame        │
│  • Broadcasts to all monitors       │
└─────────────────────────────────────┘
           │
           │ WebRTC Connection
           │ Signaling via WebSocket
           │ Media via UDP/TCP
           ▼
```

### 3. Monitor (Browser)
```
┌─────────────────────────────────────┐
│  web/monitor_webrtc.html            │
├─────────────────────────────────────┤
│  • Creates RTCPeerConnection        │
│  • Exchanges SDP offer/answer       │
│  • Receives video + audio tracks    │
│  • Plays in <video> element         │
│  • Displays with controls           │
└─────────────────────────────────────┘
```

## Data Flow Diagram

```
CAMERA APP                    API SERVER                    MONITOR
─────────────────────────────────────────────────────────────────────

[Video Frame]
     │
     │ JPEG bytes
     ├──────────────────▶ [WebSocket Receive]
                                  │
                                  │ Decode JPEG
                                  ▼
                         [BroadcastVideoTrack]
                                  │
                                  │ WebRTC
                                  ├──────────────────▶ [RTCPeerConnection]
                                                            │
                                                            ▼
                                                      [<video> element]
                                                            │
                                                            ▼
                                                      [Display on screen]

[Audio Chunk]
     │
     │ PCM bytes
     ├──────────────────▶ [WebSocket Receive]
                                  │
                                  │ Convert to AudioFrame
                                  ▼
                         [BroadcastAudioTrack]
                                  │
                                  │ WebRTC
                                  ├──────────────────▶ [RTCPeerConnection]
                                                            │
                                                            ▼
                                                      [<video> element]
                                                            │
                                                            ▼
                                                      [Play through speakers]
```

## Network Ports

```
┌─────────────────────────────────────────────────────────┐
│  PORT 8000 (HTTPS)                                      │
│  ├─ Web Server (serves HTML files)                      │
│  ├─ /web/monitor_webrtc.html                            │
│  └─ /web/monitor.html (old WebSocket version)           │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  PORT 8080 (HTTP)                                       │
│  ├─ API Server (FastAPI)                                │
│  ├─ /api/v1/ws/webrtc/camera (camera WebSocket)         │
│  ├─ /api/v1/ws/webrtc/monitor (monitor WebSocket)       │
│  └─ /api/v1/health (health check)                       │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  DYNAMIC PORTS (UDP/TCP)                                │
│  └─ WebRTC media streams (negotiated via ICE)           │
└─────────────────────────────────────────────────────────┘
```

## Component Interaction

```
┌────────────────────────────────────────────────────────────────┐
│                         STARTUP SEQUENCE                        │
└────────────────────────────────────────────────────────────────┘

1. start-all.bat
   ├─ Starts Web Server (port 8000)
   └─ Starts API Server (port 8080)

2. start-camera.bat
   ├─ Opens camera (OpenCV)
   ├─ Opens microphone (PyAudio)
   └─ Connects to ws://localhost:8080/api/v1/ws/webrtc/camera

3. open-monitor-webrtc.bat
   ├─ Opens browser to https://192.168.1.9:8000/web/monitor_webrtc.html
   └─ User clicks "Connect"

4. WebRTC Connection
   ├─ Monitor creates RTCPeerConnection
   ├─ Monitor sends SDP offer via WebSocket
   ├─ API sends SDP answer via WebSocket
   ├─ ICE candidates exchanged
   ├─ Media connection established
   └─ Video + audio streaming begins
```

## Technology Stack

```
┌─────────────────────────────────────────────────────────┐
│  CAMERA APP (Python)                                    │
│  ├─ OpenCV: Video capture                               │
│  ├─ PyAudio: Audio capture                              │
│  ├─ websockets: WebSocket client                        │
│  └─ asyncio: Async I/O                                  │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  API SERVER (Python)                                    │
│  ├─ FastAPI: Web framework                              │
│  ├─ aiortc: WebRTC implementation                       │
│  ├─ av: Audio/video processing                          │
│  └─ uvicorn: ASGI server                                │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  MONITOR (Browser)                                      │
│  ├─ WebRTC API: Native browser support                  │
│  ├─ WebSocket API: Signaling                            │
│  ├─ <video> element: Playback                           │
│  └─ JavaScript: UI logic                                │
└─────────────────────────────────────────────────────────┘
```

## Latency Breakdown

```
┌─────────────────────────────────────────────────────────┐
│  TOTAL LATENCY: ~50-100ms                               │
├─────────────────────────────────────────────────────────┤
│  Camera capture:        ~10ms                           │
│  JPEG encoding:         ~5ms                            │
│  WebSocket send:        ~5ms                            │
│  WebRTC processing:     ~10ms                           │
│  Network transmission:  ~10ms                           │
│  Browser decode:        ~10ms                           │
│  Display:               ~10ms                           │
└─────────────────────────────────────────────────────────┘

Compare to WebSocket-only: ~500-1000ms
```

## Scalability

```
┌─────────────────────────────────────────────────────────┐
│  CURRENT SETUP                                          │
│  1 Camera → 1 API Server → N Monitors                   │
│                                                          │
│  Each monitor gets its own WebRTC connection            │
│  API server broadcasts to all monitors simultaneously   │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  FUTURE EXPANSION (Optional)                            │
│  N Cameras → 1 API Server → M Monitors                  │
│                                                          │
│  Each camera connects to API                            │
│  Monitors can select which camera to view               │
│  API manages multiple broadcast tracks                  │
└─────────────────────────────────────────────────────────┘
```

## Security

```
┌─────────────────────────────────────────────────────────┐
│  AUTHENTICATION                                         │
│  ├─ AUTH_TOKEN required for all connections             │
│  ├─ Token passed via query parameter                    │
│  └─ Validated on server side                            │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  ENCRYPTION                                             │
│  ├─ HTTPS for web pages (port 8000)                     │
│  ├─ WSS for WebSocket signaling (optional)              │
│  └─ DTLS for WebRTC media (built-in)                    │
└─────────────────────────────────────────────────────────┘
```

## Comparison: WebSocket vs WebRTC

```
┌─────────────────────────────────────────────────────────┐
│  WEBSOCKET APPROACH (Old)                               │
├─────────────────────────────────────────────────────────┤
│  Camera → WebSocket → API → WebSocket → Monitor         │
│                                                          │
│  • High latency (500-1000ms)                            │
│  • No built-in audio support                            │
│  • Simple implementation                                │
│  • Works on all browsers                                │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  WEBRTC APPROACH (New)                                  │
├─────────────────────────────────────────────────────────┤
│  Camera → WebSocket → API → WebRTC → Monitor            │
│                                                          │
│  • Low latency (50-100ms) ✅                            │
│  • Built-in audio support ✅                            │
│  • More complex implementation                          │
│  • Requires modern browser                              │
│  • Better quality ✅                                    │
└─────────────────────────────────────────────────────────┘
```

## File Structure

```
project/
├── server_app/
│   └── main.py                    # Camera app
├── api/
│   ├── main.py                    # API entry point
│   └── routes/
│       └── webrtc_stream.py       # WebRTC backend
├── web/
│   ├── monitor_webrtc.html        # WebRTC monitor
│   └── monitor.html               # Old WebSocket monitor
├── start-all.bat                  # Start servers
├── start-camera.bat               # Start camera
├── open-monitor-webrtc.bat        # Open monitor
└── WEBRTC_SETUP.md               # Documentation
```

## Summary

This architecture provides:
- ✅ Real-time streaming with low latency
- ✅ Audio + video synchronized
- ✅ Scalable to multiple monitors
- ✅ Professional quality
- ✅ Easy to understand and maintain

Perfect for your school project! 🎓
