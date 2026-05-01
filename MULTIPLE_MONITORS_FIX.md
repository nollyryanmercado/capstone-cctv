# Multiple Monitors Fix + Embedded Mobile Monitor

## Issues Fixed

### 1. ✅ Multiple Monitors Support
**Problem**: Camera could only connect to ONE monitor at a time
**Root Cause**: Used single `pc` variable instead of Map of connections
**Fix**: Changed to `peerConnections = new Map()` to support multiple monitors

### 2. ✅ Embedded Mobile Monitor
**Problem**: Opening browser was inconvenient
**Fix**: Created simple WebView that loads monitor page in iframe

## Changes Made

### Camera Page (`web/index.html`)
- Changed from `let pc = null` to `const peerConnections = new Map()`
- Each monitor gets its own RTCPeerConnection
- Status shows "Streaming to N monitor(s)"
- Automatically handles monitor connect/disconnect
- Cleans up connections when monitors leave

### Mobile Monitor (`components/WebRTCMonitorView.tsx`)
- Simple WebView with iframe loading monitor page
- No complex WebRTC code in React Native
- Uses native browser WebRTC support
- Shows loading indicator

## How It Works

### Multiple Monitors Flow:
```
1. Camera starts and registers with signaling server
2. Monitor 1 connects → sends offer → camera creates PC #1 → sends answer
3. Monitor 2 connects → sends offer → camera creates PC #2 → sends answer
4. Camera streams to BOTH monitors simultaneously
5. Monitor 1 disconnects → camera closes PC #1, keeps PC #2
6. Status updates: "Streaming to 1 monitor(s)"
```

### Mobile Monitor Flow:
```
1. User taps "Monitor Feed" in mobile app
2. WebView loads with iframe pointing to monitor.html
3. Monitor page runs in WebView with full browser features
4. WebRTC connects normally (browser handles it)
5. Detection overlays work as expected
```

## Testing

### Test Multiple Monitors:
1. Open camera page: http://192.168.1.9:8000/
2. Click "Start Camera"
3. Open monitor #1: http://192.168.1.9:8000/monitor.html
4. Open monitor #2 in another tab/window
5. Both should show the same camera feed
6. Camera status should say "Streaming to 2 monitor(s)"

### Test Mobile Monitor:
1. Open mobile app
2. Tap "Monitor Feed"
3. Monitor loads in embedded view
4. Select camera source
5. Click "Connect"
6. Should see live feed with detection

## Benefits

### Multiple Monitors:
- ✅ Security team can have multiple viewing stations
- ✅ One camera, many viewers
- ✅ Automatic connection management
- ✅ No manual configuration needed

### Embedded Mobile:
- ✅ No need to switch apps
- ✅ Full monitor features in app
- ✅ Simple implementation
- ✅ Uses proven web code

## Technical Details

### Peer Connection Management:
```javascript
// Before (single monitor):
let pc = null;

// After (multiple monitors):
const peerConnections = new Map(); // Map<monitorId, RTCPeerConnection>

// Create connection for each monitor:
peerConnections.set(monitorId, new RTCPeerConnection(...));

// Clean up when monitor disconnects:
peerConnections.delete(monitorId);
```

### Mobile WebView:
```typescript
// Simple iframe approach:
<iframe src="http://192.168.1.9:8000/monitor.html" />

// WebView handles all WebRTC complexity
// No need for React Native WebRTC libraries
```

## Files Modified

1. `web/index.html` - Multiple monitor support
2. `components/WebRTCMonitorView.tsx` - Embedded monitor

## Known Limitations

- All monitors see the same camera (no individual control)
- Detection runs once, results sent to all monitors
- Mobile WebView requires good network (same as browser)

## Future Enhancements

If needed later:
- Per-monitor camera selection
- Individual detection settings per monitor
- Recording on specific monitors
- Monitor-specific overlays

For POC, current implementation is sufficient!
