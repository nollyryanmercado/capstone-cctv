# What to Expect - WebRTC with Detection

## Visual Guide

### Camera Page (`https://localhost:8000/web/`)

```
┌─────────────────────────────────────────────────────┐
│ 🎥 Face Recognition    [Camera ▼] [Start Camera]   │
│                                    🟢 Streaming     │
├─────────────────────────────────────────────────────┤
│                                                     │
│                                                     │
│              YOUR CAMERA FEED                       │
│              (mirrored view)                        │
│                                                     │
│                                                     │
├─────────────────────────────────────────────────────┤
│ Connection                                          │
│ Status: Streaming                                   │
│ Client ID: camera-abc123                            │
│                                                     │
│ Settings                                            │
│ API Endpoint: http://192.168.1.9:8080              │
│ Mirror video: On (front cam)                        │
│                                                     │
│ Log                                                 │
│ [time] Camera started                               │
│ [time] Signaling connected                          │
│ [time] Registered as camera                         │
│ [time] WebRTC: connected                            │
└─────────────────────────────────────────────────────┘
```

### Monitor Page (`https://192.168.1.9:8000/web/monitor.html`)

```
┌──────────────────────────────────────────────────────────────────┐
│ 👁️ GuardianEye    🟢 Connected  [Camera ▼] [Connect] [📹 Camera]│
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌────────────────────────────────┐  ┌──────────────────────┐  │
│  │                                │  │ Live Stats           │  │
│  │   ┌─────────────────────┐      │  │ FPS: 30.0            │  │
│  │   │ John Doe  95%       │      │  │ Latency: 45ms        │  │
│  │   │                     │      │  │ Faces: 1             │  │
│  │   │      YOUR FACE      │      │  │ Frames: 1234         │  │
│  │   │                     │      │  └──────────────────────┘  │
│  │   │                     │      │                            │
│  │   └─────────────────────┘      │  ┌──────────────────────┐  │
│  │                                │  │ Detected Faces       │  │
│  │   LIVE VIDEO FROM CAMERA       │  │ ┌──────────────────┐ │  │
│  │   (with bounding boxes)        │  │ │ John Doe    95%  │ │  │
│  │                                │  │ └──────────────────┘ │  │
│  │                                │  └──────────────────────┘  │
│  └────────────────────────────────┘                            │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

## Bounding Box Colors

### Known Face (Recognized)
```
┌─────────────────────┐
│ John Doe  95%       │  ← Green label with name and confidence
│                     │
│                     │  ← Green box around face
│      😊 FACE        │
│                     │
│                     │
└─────────────────────┘
```

### Unknown Face (Not Recognized)
```
┌─────────────────────┐
│ Unknown  45%        │  ← Red label
│                     │
│                     │  ← Red box around face
│      😐 FACE        │
│                     │
│                     │
└─────────────────────┘
```

### Tracked Object
```
┌─────────────────────┐
│ Track #1 👤 person  │  ← Cyan label
│                     │
│                     │  ← Cyan box around object
│      🚶 PERSON      │
│                     │
│                     │
└─────────────────────┘
```

## Expected Logs

### Camera Page Console
```
[12:34:56] Found 1 camera(s)
[12:34:57] Camera started
[12:34:57] Setting up WebRTC P2P...
[12:34:57] Signaling connected
[12:34:57] Registered as camera
[12:34:58] Found 1 monitor(s)
[12:34:58] Connecting to monitor-xyz789...
[12:34:58] Added video track
[12:34:58] Sent offer
[12:34:59] Received answer
[12:34:59] WebRTC: connected
```

### Monitor Page Console
```
[12:34:58] Connecting to WebRTC signaling...
[12:34:58] Signaling connected
[12:34:58] Registered as monitor
[12:34:58] Found 1 camera(s)
[12:34:58] Creating peer connection to camera-abc123...
[12:34:58] Created offer
[12:34:58] Sent offer to camera
[12:34:59] Received answer from camera
[12:34:59] WebRTC connected!
[12:34:59] Received video track
[12:34:59] Detection service connected
[12:34:59] Started face detection
```

### API Server Console
```
INFO:     [WebRTC] Registered camera: camera-abc123
INFO:     [WebRTC] Registered monitor: monitor-xyz789
INFO:     [WebRTC] Relayed offer from monitor-xyz789 to camera-abc123
INFO:     [WebRTC] Relayed answer from camera-abc123 to monitor-xyz789
INFO:     [WebRTC Detection] Client connected
INFO:     [WebRTC Detection] 1 faces, 0 objects - 45.2ms
INFO:     [WebRTC Detection] 1 faces, 0 objects - 43.8ms
INFO:     [WebRTC Detection] 1 faces, 0 objects - 44.5ms
```

## Stats Panel

```
┌──────────────────────┐
│ Live Stats           │
├──────────────────────┤
│ FPS        30.0      │  ← Video frame rate
│ Latency    45ms      │  ← Detection processing time
│ Faces      1         │  ← Number of faces detected
│ Frames     1234      │  ← Total frames processed
└──────────────────────┘
```

## Faces Panel

```
┌──────────────────────┐
│ Detected Faces       │
├──────────────────────┤
│ ┌──────────────────┐ │
│ │ John Doe    95%  │ │  ← Known face (green)
│ └──────────────────┘ │
│ ┌──────────────────┐ │
│ │ Unknown     45%  │ │  ← Unknown face (red)
│ └──────────────────┘ │
└──────────────────────┘
```

## Pose/Action Panel

```
┌──────────────────────┐
│ Pose / Action        │
├──────────────────────┤
│ Standing             │  ← Detected pose/action
└──────────────────────┘
```

## Success Indicators

✅ **Camera Page:**
- Green dot next to "Streaming"
- Log shows "WebRTC: connected"
- Your camera feed is visible

✅ **Monitor Page:**
- Green dot next to "Connected"
- Log shows "WebRTC connected!"
- Log shows "Detection service connected"
- Video is playing
- Bounding boxes appear around faces
- Face names and confidence scores visible

✅ **API Server:**
- No errors in console
- Shows "[WebRTC Detection] X faces, Y objects - Zms"

## Troubleshooting

### No bounding boxes?
- Check monitor page log for "Detection service connected"
- Check API server log for "[WebRTC Detection]" messages
- Verify your face is visible in the video
- Wait a few seconds for first detection

### Boxes in wrong position?
- This is normal - detection runs every 500ms
- Boxes update 2 times per second
- Video runs at 30 FPS for smooth playback

### "Unknown" instead of your name?
- You need to register your face first
- Use the registration endpoint to add your face
- Or check if your face encoding exists in `api/known_faces/`

## Performance Notes

- **Video**: Smooth 30 FPS (WebRTC native)
- **Detection**: Updates every 500ms (2 FPS)
- **Latency**: ~40-50ms processing time
- **Bandwidth**: Efficient (P2P WebRTC)

This is normal and expected for a POC system!
