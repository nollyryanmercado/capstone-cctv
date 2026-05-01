# Mobile App Monitor Functionality - SETUP

## Overview

The mobile app now has **Monitor Mode** - allowing you to view WebRTC camera streams from other devices (laptop cameras, other phones) with real-time face detection overlays.

## Installation

### 1. Install Required Dependency

```bash
npm install react-native-webview
```

OR

```bash
npx expo install react-native-webview
```

### 2. Rebuild the App

```bash
# For Expo
npx expo start --clear

# Or if using bare React Native
npx react-native run-android
# or
npx react-native run-ios
```

## Features

### Monitor Mode
- ✅ Receives WebRTC video streams from remote cameras
- ✅ Real-time face detection with bounding boxes
- ✅ Face recognition (green = known, red = unknown)
- ✅ Pose estimation and action detection
- ✅ Low latency peer-to-peer streaming
- ✅ Works with laptop cameras and other phones

### Phone Camera Mode (Existing)
- ✅ Uses phone as camera source
- ✅ Streams to other monitors
- ✅ Real-time detection on device

## Usage

### As Monitor (NEW!)

1. **Open App** → Tap "Monitor Feed"
2. **Wait for Connection** → Shows "Connecting to camera..."
3. **View Stream** → See live video from remote camera
4. **See Detections** → Bounding boxes and labels overlay

### As Camera (Existing)

1. **Open App** → Tap "Phone Camera"
2. **Allow Permissions** → Camera access
3. **Stream Active** → Other monitors can view your feed

## Architecture

```
┌─────────────────────┐
│  Laptop Camera      │
│  (web browser)      │
└──────────┬──────────┘
           │
           │ WebRTC P2P
           │
           ↓
┌─────────────────────────┐
│  Signaling Server       │
│  (API Backend)          │
└──────────┬──────────────┘
           │
           │ WebRTC P2P
           │
           ↓
┌─────────────────────┐
│  Mobile Monitor     │
│  (React Native)     │
│                     │
│  - WebView          │
│  - WebRTC           │
│  - Detection        │
└─────────────────────┘
```

## How It Works

### 1. WebView Integration
- Embeds HTML/JavaScript WebRTC client
- Handles peer-to-peer connection
- Receives video stream

### 2. Detection Pipeline
- Captures frames from video stream
- Sends to backend detection service
- Receives detection results
- Draws overlays on video

### 3. Communication
- WebRTC for video streaming (P2P)
- WebSocket for signaling
- WebSocket for detection results
- React Native bridge for UI updates

## Files Created

- ✅ `components/WebRTCMonitorView.tsx` - Monitor component with WebRTC

## Files Modified

- ✅ `App.tsx` - Added monitor mode and menu option

## Menu Structure

```
┌─────────────────────────────────┐
│  GuardianEye                    │
│  Smart Surveillance System      │
├─────────────────────────────────┤
│  📺 Monitor Feed                │  ← NEW!
│  View camera streams remotely   │
├─────────────────────────────────┤
│  📹 Phone Camera                │
│  Use this device as camera      │
├─────────────────────────────────┤
│  ➕ Register Face               │
│  Add authorized person          │
├─────────────────────────────────┤
│  👥 Manage Users                │
│  View & remove authorized users │
└─────────────────────────────────┘
```

## Testing

### Test 1: Monitor Laptop Camera

1. **Start laptop camera** (web browser)
   - Open `https://localhost:8000/web/`
   - Start camera

2. **Open mobile app**
   - Tap "Monitor Feed"
   - Wait for connection

3. **Expected**:
   - See laptop camera feed on phone
   - Bounding boxes around faces
   - Face names and confidence scores

### Test 2: Monitor Another Phone

1. **Phone A**: Tap "Phone Camera"
2. **Phone B**: Tap "Monitor Feed"
3. **Expected**: Phone B shows Phone A's camera

### Test 3: Multiple Monitors

1. **Start laptop camera**
2. **Open monitor on phone**
3. **Open monitor on web browser**
4. **Expected**: Both receive the same stream

## Troubleshooting

### "Connecting to camera..." Forever

**Cause**: No cameras available
**Solution**: 
- Start a camera source first (laptop or another phone)
- Check API server is running
- Verify network connectivity

### Black Screen

**Cause**: WebRTC connection failed
**Solution**:
- Check both devices on same network
- Restart the app
- Check API server logs

### No Bounding Boxes

**Cause**: Detection service not connected
**Solution**:
- Check API server is running
- Verify detection endpoint is accessible
- Check console logs in app

### WebView Not Loading

**Cause**: react-native-webview not installed
**Solution**:
```bash
npx expo install react-native-webview
npx expo start --clear
```

## Performance

- **Video**: 30 FPS (smooth WebRTC)
- **Detection**: 2 FPS (every 500ms)
- **Latency**: Low (P2P connection)
- **Battery**: Moderate usage (video decoding + detection)

## Limitations

- Requires same network (or TURN server for remote)
- One camera source at a time
- Detection runs on backend (not on-device)
- Requires active internet connection

## Benefits

### For Users
- ✅ View cameras remotely on phone
- ✅ No need for laptop to monitor
- ✅ Mobile surveillance capability
- ✅ Real-time face detection

### For System
- ✅ Flexible monitoring options
- ✅ Multi-device support
- ✅ Consistent detection across platforms
- ✅ Scalable architecture

## Next Steps

1. Install dependency: `npx expo install react-native-webview`
2. Rebuild app: `npx expo start --clear`
3. Test monitor mode
4. Enjoy mobile monitoring!

## Status

✅ **READY TO INSTALL AND TEST**

Install the dependency and rebuild the app to use monitor mode!
