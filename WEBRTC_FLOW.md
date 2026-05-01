# WebRTC Connection Flow

## Step-by-Step Connection Process

```
┌──────────────────────────────────────────────────────────────────────┐
│                         STEP 1: STARTUP                              │
└──────────────────────────────────────────────────────────────────────┘

Camera Page                    Signaling Server              Monitor Page
    │                                 │                            │
    │  1. getUserMedia()              │                            │
    │  (get camera access)            │                            │
    │                                 │                            │
    │  2. Connect WebSocket           │                            │
    ├────────────────────────────────>│                            │
    │                                 │                            │
    │  3. Register as "camera"        │                            │
    ├────────────────────────────────>│                            │
    │                                 │                            │
    │  ✅ "Registered as camera"      │                            │
    │<────────────────────────────────┤                            │
    │                                 │                            │


┌──────────────────────────────────────────────────────────────────────┐
│                    STEP 2: MONITOR CONNECTS                          │
└──────────────────────────────────────────────────────────────────────┘

Camera Page                    Signaling Server              Monitor Page
    │                                 │                            │
    │                                 │  1. Connect WebSocket      │
    │                                 │<───────────────────────────┤
    │                                 │                            │
    │                                 │  2. Register as "monitor"  │
    │                                 │<───────────────────────────┤
    │                                 │                            │
    │  3. Notify: "monitor available" │  ✅ "Registered as monitor"│
    │<────────────────────────────────┤───────────────────────────>│
    │                                 │                            │
    │                                 │  4. Notify: "camera available"
    │                                 │───────────────────────────>│
    │                                 │                            │


┌──────────────────────────────────────────────────────────────────────┐
│                    STEP 3: WEBRTC NEGOTIATION                        │
└──────────────────────────────────────────────────────────────────────┘

Camera Page                    Signaling Server              Monitor Page
    │                                 │                            │
    │                                 │  1. Create RTCPeerConnection
    │                                 │                            │
    │                                 │  2. Create Offer           │
    │                                 │    (SDP with video/audio)  │
    │                                 │                            │
    │  3. Relay Offer                 │  Send Offer                │
    │<────────────────────────────────┤<───────────────────────────┤
    │                                 │                            │
    │  4. Create Answer               │                            │
    │     (SDP response)              │                            │
    │                                 │                            │
    │  Send Answer                    │  5. Relay Answer           │
    ├────────────────────────────────>│───────────────────────────>│
    │                                 │                            │


┌──────────────────────────────────────────────────────────────────────┐
│                    STEP 4: ICE CANDIDATE EXCHANGE                    │
└──────────────────────────────────────────────────────────────────────┘

Camera Page                    Signaling Server              Monitor Page
    │                                 │                            │
    │  1. Generate ICE candidates     │  Generate ICE candidates   │
    │     (network paths)             │     (network paths)        │
    │                                 │                            │
    │  Send ICE                       │  Relay ICE                 │
    ├────────────────────────────────>│───────────────────────────>│
    │                                 │                            │
    │  Relay ICE                      │  Send ICE                  │
    │<────────────────────────────────┤<───────────────────────────┤
    │                                 │                            │


┌──────────────────────────────────────────────────────────────────────┐
│                    STEP 5: DIRECT CONNECTION                         │
└──────────────────────────────────────────────────────────────────────┘

Camera Page                                                  Monitor Page
    │                                                              │
    │  ✅ WebRTC: connected                                        │
    │                                                              │
    │═══════════════════════════════════════════════════════════>│
    │                                                              │
    │              DIRECT PEER-TO-PEER VIDEO STREAM                │
    │                  (no server involved)                        │
    │                                                              │
    │═══════════════════════════════════════════════════════════>│
    │                                                              │
    │  ✅ Streaming                                ✅ Video playing│
    │                                                              │
```

## Key Points

1. **Signaling Phase** (Steps 1-4):
   - Uses WebSocket
   - Server relays messages
   - Establishes connection parameters

2. **Streaming Phase** (Step 5):
   - Direct peer-to-peer
   - No server involvement
   - Low latency, high quality

## Message Types

### Registration
```json
{
  "type": "register",
  "id": "camera-abc123",
  "clientType": "camera"
}
```

### Peer List
```json
{
  "type": "peers",
  "peers": ["camera-abc123", "monitor-xyz789"]
}
```

### SDP Offer
```json
{
  "type": "offer",
  "target": "monitor-xyz789",
  "data": {
    "type": "offer",
    "sdp": "v=0\r\no=- ..."
  }
}
```

### SDP Answer
```json
{
  "type": "answer",
  "target": "camera-abc123",
  "data": {
    "type": "answer",
    "sdp": "v=0\r\no=- ..."
  }
}
```

### ICE Candidate
```json
{
  "type": "ice",
  "target": "monitor-xyz789",
  "data": {
    "candidate": "candidate:...",
    "sdpMid": "0",
    "sdpMLineIndex": 0
  }
}
```

## Connection States

### Camera Page
1. `disconnected` - Initial state
2. `connecting` - WebSocket connecting
3. `connected` - Signaling connected
4. `streaming` - WebRTC connected, video streaming

### Monitor Page
1. `disconnected` - Initial state
2. `connecting` - WebSocket connecting
3. `connected` - WebRTC connected, receiving video

## Logs to Watch For

### Camera Page
```
[timestamp] Found 2 camera(s)
[timestamp] Camera started
[timestamp] Setting up WebRTC P2P...
[timestamp] Signaling connected
[timestamp] Registered as camera
[timestamp] Found 1 monitor(s)
[timestamp] Connecting to monitor-xyz789...
[timestamp] Added video track
[timestamp] Sent offer
[timestamp] Received answer
[timestamp] WebRTC: connected
```

### Monitor Page
```
[timestamp] Connecting to WebRTC signaling...
[timestamp] Signaling connected
[timestamp] Registered as monitor
[timestamp] Found 1 camera(s)
[timestamp] Creating peer connection to camera-abc123...
[timestamp] Created offer
[timestamp] Sent offer to camera
[timestamp] Received answer from camera
[timestamp] WebRTC connected!
[timestamp] Received video track
```

## Troubleshooting by State

### Stuck at "Connecting..."
- Check API server is running
- Verify endpoint URL is correct
- Check network connectivity

### "Registered" but no video
- Check both peers are registered
- Look for "Found X camera(s)" / "Found X monitor(s)"
- Verify offer/answer exchange in logs

### "WebRTC: connecting" forever
- ICE candidates may be blocked
- Check firewall settings
- Verify both devices on same network
- Try refreshing both pages

### Video freezes
- Network issue (packet loss)
- WebRTC will try to recover automatically
- Check connection state in logs
