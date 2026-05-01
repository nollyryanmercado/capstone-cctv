# WebRTC Camera Streaming Setup

## Overview

This system uses **WebRTC peer-to-peer** streaming to send camera video from one browser to another with low latency.

## Architecture

```
Camera Page (index.html)
    ↓ WebRTC P2P
    ↓ (via signaling server)
    ↓
Monitor Page (monitor.html)
```

- **Camera Page**: `https://localhost:8000/web/` - Captures browser camera and streams via WebRTC
- **Monitor Page**: `https://192.168.1.9:8000/web/monitor.html` - Receives WebRTC stream and displays it
- **Signaling Server**: `ws://192.168.1.9:8080/api/v1/ws/webrtc-signaling` - Facilitates WebRTC connection setup

## How It Works

1. **Camera page** opens and accesses browser camera
2. Camera page connects to signaling server and registers as "camera"
3. **Monitor page** opens and connects to signaling server, registers as "monitor"
4. Signaling server notifies both peers about each other
5. Camera and monitor establish **direct WebRTC peer connection**
6. Video/audio streams directly from camera to monitor (peer-to-peer)

## Usage

### Step 1: Start the servers

```bash
.\start-all.bat
```

This starts:
- API server on port 8080 (HTTP)
- Web server on port 8000 (HTTPS)

### Step 2: Open Camera Page

On the device with the camera (laptop):
```
https://localhost:8000/web/
```

1. Select your camera from dropdown
2. Click "Start Camera"
3. Allow camera permissions
4. Wait for "Registered as camera" in log

### Step 3: Open Monitor Page

On any device on the same network:
```
https://192.168.1.9:8000/web/monitor.html
```

The monitor will automatically:
1. Connect to signaling server
2. Discover the camera peer
3. Establish WebRTC connection
4. Display the live video stream

## Troubleshooting

### No video on monitor

1. Check both pages show "WebRTC connected" in logs
2. Verify both pages are using the same API endpoint (192.168.1.9:8080)
3. Check browser console for errors
4. Try refreshing both pages

### Camera not detected

1. Make sure camera page is opened BEFORE monitor page
2. Check camera permissions in browser
3. Verify camera is not being used by another app

### Connection fails

1. Check firewall allows WebRTC traffic
2. Verify both devices are on same network
3. Check API server is running on port 8080
4. Try using STUN server (already configured)

## Technical Details

- **Protocol**: WebRTC (peer-to-peer)
- **Signaling**: WebSocket at `/api/v1/ws/webrtc-signaling`
- **STUN Server**: `stun:stun.l.google.com:19302`
- **Video Codec**: Browser default (usually VP8 or H.264)
- **Audio**: Enabled (if available)

## Benefits of WebRTC

- **Low latency**: Direct peer-to-peer connection
- **High quality**: No server-side compression
- **Efficient**: No server bandwidth usage for video
- **Scalable**: Server only handles signaling, not video data

## Notes

- This is a **POC for school assignment** - simplified implementation
- No authentication on signaling server (add if needed)
- Supports only 1 camera and 1 monitor at a time
- No recording or storage of video
