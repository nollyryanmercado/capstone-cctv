# Detection System Troubleshooting 🔍

## Issue: Detection Not Working in Monitor

The detection system appears to be broken in the monitor interface, showing:
- 0ms latency
- 0 faces detected
- "No detections yet..." message

## ✅ What's Working

1. **CCTV Processor**: ✅ Initializes correctly and processes frames
2. **YOLO Model**: ✅ Loads successfully 
3. **API Import**: ✅ No import errors
4. **Server Startup**: ✅ Starts without errors

## 🔍 Diagnostic Steps

### 1. Check Browser Console
Open browser developer tools (F12) and look for:
- WebSocket connection errors
- JavaScript errors in console
- Network tab for failed requests

### 2. Check Server Logs
Look for these messages in server output:
```
[WebRTC Detection] Client connected
[WebRTC Detection] Processing error: ...
[WebRTC Detection] Client disconnected
```

### 3. Test WebSocket Connection
The detection uses WebSocket endpoint:
```
ws://192.168.1.9:8080/api/v1/ws/webrtc-detection
```

### 4. Verify Video Stream
Check if:
- Camera feed is visible in monitor
- Video element is playing (not paused/frozen)
- Video has valid dimensions (not 0x0)

## 🛠️ Temporary Fix Applied

**Disabled mobile notifications** in detection pipeline to isolate the issue:
```python
# Temporarily disabled to isolate detection issues
# try:
#     await _send_detection_notifications(result)
# except Exception as e:
#     logger.warning(f"[Mobile Notification] Failed to send notifications: {e}")
```

## 🧪 Testing Steps

### Test 1: Restart Server
```bash
# Stop current server (Ctrl+C)
python start_dual_server.py
```

### Test 2: Check Monitor Connection
1. Open: `http://192.168.1.9:8001/web/monitor.html`
2. Click "Connect" button
3. Check if status shows "Connected"
4. Look for camera feed

### Test 3: Check Detection WebSocket
1. Open browser developer tools (F12)
2. Go to Network tab
3. Filter by "WS" (WebSocket)
4. Look for `webrtc-detection` connection
5. Check if it shows "101 Switching Protocols"

### Test 4: Manual Frame Test
If WebSocket is connected but no detections:
1. Check if frames are being sent (Network tab shows data)
2. Look for processing errors in server logs
3. Verify video element has valid frames

## 🔧 Common Issues & Solutions

### Issue: WebSocket Connection Failed
**Symptoms**: No detection WebSocket in Network tab
**Solution**: 
- Check if API server is running on port 8080
- Verify firewall/antivirus not blocking WebSocket
- Try different browser

### Issue: Video Not Playing
**Symptoms**: Black screen or frozen video
**Solution**:
- Check WebRTC signaling connection
- Verify camera source is available
- Try refreshing the page

### Issue: Frames Not Processing
**Symptoms**: WebSocket connected but 0ms latency
**Solution**:
- Check if video element has valid dimensions
- Verify frame capture is working
- Look for JavaScript errors

### Issue: Processing Errors
**Symptoms**: Server logs show processing errors
**Solution**:
- Check CCTV processor initialization
- Verify image format/encoding
- Check available memory

## 📊 Expected Behavior

**When Working Correctly:**
- Status: "Connected" (green dot)
- Latency: 100-500ms (not 0ms)
- Faces: Shows actual count
- Detection log: Shows detection entries
- Server logs: Shows processing messages

**Server Log Example:**
```
[WebRTC Detection] Client connected
[WebRTC Detection] 2 faces, 1 objects - 234.5ms
[WebRTC Detection] 1 faces, 1 objects - 198.2ms
```

## 🎯 Next Steps

1. **Restart server** with mobile notifications disabled
2. **Test detection** - should work without notifications
3. **Check browser console** for WebSocket errors
4. **Re-enable notifications** once detection is working
5. **Test mobile app** after fixing detection

## 📞 If Still Not Working

Check these files for errors:
- `api/routes/webrtc_p2p.py` - Detection WebSocket handler
- `api/services/cctv_processor.py` - Detection processing
- `web/monitor.html` - Browser-side detection code

**The detection system core is working - this is likely a WebSocket or browser connection issue.** 🔧

---

*Troubleshooting guide created: April 26, 2026*
*Detection system diagnostic steps*