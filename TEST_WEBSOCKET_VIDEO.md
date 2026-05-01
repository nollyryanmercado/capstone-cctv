# Testing WebSocket Video Streaming

## Quick Test Steps

### 1. Start the API Server
```bash
cd api
uvicorn main:app --host 0.0.0.0 --port 8080 --reload
```

### 2. Start the Camera Server
```bash
cd server_app
python main.py
```

### 3. Open Monitor in Browser
- Navigate to: `http://192.168.1.9:8080/monitor.html`
- Or open `web/monitor.html` directly

### 4. What to Look For

#### ✅ Success Indicators:
- Video appears on canvas (not blank black screen)
- Smooth video playback (no stuttering)
- Detection boxes appear every 3 seconds
- Console shows: `Detection data updated: {faces: X, trackedObjects: Y, hasFrame: true}`
- No errors about missing `frame` variable
- No pandas import errors

#### ❌ Failure Indicators:
- Black screen (no video)
- Console errors about `frame` not defined
- Console errors about `pandas` module
- Stuttering or frozen video
- Detection boxes not appearing

### 5. Console Commands for Debugging

#### Check if frames are being received:
Open browser console (F12) and look for:
```
Detection data updated: {faces: 0, trackedObjects: 1, hasFrame: true}
```

#### Check backend logs:
Look for:
```
[ws/stream] Detection: X objects, Y faces - Z.Zms
```

### 6. Common Issues and Fixes

#### Issue: Black screen, no video
**Cause**: Frames not being sent or decoded properly
**Fix**: Check browser console for errors, verify WebSocket connection

#### Issue: "frame is not defined" error
**Cause**: Backend trying to encode undefined variable
**Fix**: Already fixed - using `frame_bytes` instead

#### Issue: "No module named 'pandas'" error
**Cause**: DeepFace dependency missing
**Fix**: Already fixed - pandas added to requirements.txt and installed

#### Issue: Video stutters or lags
**Cause**: Too many frames being sent
**Fix**: Already optimized - detection every 3 seconds, but video streams continuously

## Expected Performance

- **Video FPS**: 30-60 FPS (smooth playback)
- **Detection Interval**: Every 3 seconds
- **Latency**: < 100ms (WebSocket is fast)
- **CPU Usage**: Moderate (detection is expensive, but only runs every 3s)

## Verification Checklist

- [ ] API server starts without errors
- [ ] Camera server connects to API
- [ ] Monitor page loads successfully
- [ ] WebSocket connection established
- [ ] Video appears on canvas
- [ ] Video plays smoothly
- [ ] Detection boxes appear every 3 seconds
- [ ] No console errors
- [ ] Face detection works (if faces present)
- [ ] Object tracking works (cyan boxes)

## Status: Ready for Testing ✅
