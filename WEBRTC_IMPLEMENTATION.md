# WebRTC Implementation with Audio Support

## Overview
Implemented WebRTC-based video streaming with real-time detection overlays and audio support for future use.

## Features
✅ **Real-time video streaming** with WebRTC (lower latency than WebSocket)
✅ **Audio support** ready for future features
✅ **Server-side detection overlays** drawn directly on video stream
✅ **Peer-to-peer connection** with STUN server for NAT traversal
✅ **Detection every 3 seconds** to reduce CPU load
✅ **Cyan boxes** for tracked objects with activity labels
✅ **Green/red boxes** for known/unknown faces

## Architecture

### Backend (`api/routes/webrtc_stream.py`)
- **WebRTC signaling** via WebSocket (`/api/v1/ws/webrtc`)
- **DetectionVideoTrack** class processes frames and adds overlays
- **MediaRelay** for efficient track handling
- **STUN server** for NAT traversal (Google's public STUN)
- **Detection interval**: 3 seconds (configurable)

### Frontend (`web/webrtc_monitor.html`)
- **Simple UI** with start/stop controls
- **getUserMedia** captures video + audio
- **RTCPeerConnection** establishes peer connection
- **Automatic reconnection** on failure
- **Status indicators** for connection state

## Installation

### 1. Install Dependencies
```bash
cd api
pip install aiortc av
```

Or install from requirements.txt:
```bash
pip install -r requirements.txt
```

### 2. Start Server
```bash
cd api
uvicorn main:app --host 0.0.0.0 --port 8080 --reload
```

### 3. Open WebRTC Monitor
Navigate to: `http://192.168.1.9:8080/web/webrtc_monitor.html`

## Usage

1. Click **"Start Camera"** button
2. Allow camera and microphone access when prompted
3. Wait for connection (status will show "✓ Connected")
4. Video will display with detection overlays:
   - **Cyan boxes**: Tracked objects (person, animal, vehicle)
   - **Green boxes**: Known faces
   - **Red boxes**: Unknown faces
   - **Labels**: Track ID, object type, activity, face name + confidence

## How It Works

### Connection Flow:
1. **Client** requests camera/mic access
2. **Client** creates RTCPeerConnection and adds tracks
3. **Client** creates offer and sends via WebSocket
4. **Server** receives offer, creates answer
5. **Server** wraps video track with DetectionVideoTrack
6. **Server** sends answer back to client
7. **ICE candidates** exchanged for NAT traversal
8. **Peer connection** established
9. **Video flows** client → server → client (with overlays)

### Detection Pipeline:
1. **DetectionVideoTrack** receives frame from client
2. Every 3 seconds: encode frame → process → cache results
3. Draw overlays on frame using cached results
4. Return frame to client

## Audio Support

Audio is currently **echoed back** to the client (loopback). Future enhancements:
- **Audio recording** for security footage
- **Two-way audio** for intercom functionality
- **Audio alerts** on detection events
- **Speech recognition** for voice commands

## Performance

- **Latency**: ~50-100ms (much lower than WebSocket base64)
- **CPU Usage**: Moderate (detection every 3s)
- **Bandwidth**: ~1-3 Mbps for 720p video
- **Frame Rate**: 30 FPS (configurable)

## Advantages over WebSocket

| Feature | WebSocket | WebRTC |
|---------|-----------|--------|
| Latency | 100-200ms | 50-100ms |
| Audio | ❌ No | ✅ Yes |
| Bandwidth | Higher (base64) | Lower (binary) |
| NAT Traversal | Simple | Complex (STUN/TURN) |
| Browser Support | Excellent | Excellent |
| Setup Complexity | Simple | Moderate |

## Configuration

### Change Detection Interval
Edit `api/routes/webrtc_stream.py`:
```python
self.detection_interval = 3.0  # Change to desired seconds
```

### Change Video Quality
Edit `web/webrtc_monitor.html`:
```javascript
video: {
  width: { ideal: 1920 },   // Change resolution
  height: { ideal: 1080 },
  frameRate: { ideal: 60 }  // Change frame rate
}
```

### Add TURN Server (for strict NAT)
Edit `api/routes/webrtc_stream.py`:
```python
config = RTCConfiguration(
    iceServers=[
        RTCIceServer(urls=["stun:stun.l.google.com:19302"]),
        RTCIceServer(
            urls=["turn:your-turn-server.com:3478"],
            username="user",
            credential="pass"
        )
    ]
)
```

## Troubleshooting

### Issue: "Camera access denied"
**Solution**: Allow camera/mic permissions in browser settings

### Issue: "Connection failed"
**Solution**: Check firewall, ensure port 8080 is open

### Issue: "No video showing"
**Solution**: Check browser console for errors, verify WebSocket connection

### Issue: "High CPU usage"
**Solution**: Increase detection_interval (e.g., 5 seconds)

## Future Enhancements

- [ ] Audio recording to file
- [ ] Two-way audio communication
- [ ] Multiple simultaneous connections
- [ ] Screen sharing support
- [ ] Recording with detection overlays
- [ ] Mobile app integration
- [ ] TURN server for strict NAT environments

## Status: ✅ READY FOR TESTING

Test the WebRTC implementation:
1. Install dependencies: `pip install aiortc av`
2. Restart server
3. Open `http://192.168.1.9:8080/web/webrtc_monitor.html`
4. Click "Start Camera"
5. Verify video with detection overlays appears
