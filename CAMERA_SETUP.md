# Camera Setup Guide

## Overview

The CCTV system supports three camera sources:

1. **💻 Laptop Built-in Camera** - Integrated webcam
2. **📹 USB Camera** - External USB webcam
3. **📱 Phone Camera** - Mobile device camera via React Native app

## Quick Start

### Option 1: Laptop or USB Camera

1. **Run the camera streamer:**
   ```bash
   python server_app/main.py
   ```

2. **Select your camera:**
   ```
   AVAILABLE CAMERA SOURCES
   ========================================
   [0] Laptop Built-in Camera
       Resolution: 1280x720, FPS: 30
   
   [1] USB Camera (HD)
       Resolution: 1920x1080, FPS: 30
   
   [P] Use Phone Camera (via mobile app)
   ========================================
   
   Select camera source [0-9 or P for phone]: 0
   ```

3. **View the stream:**
   - Open web monitor: `https://localhost:8000/web/monitor.html`
   - Or use mobile app to view remotely

### Option 2: Phone Camera

1. **Select phone camera option:**
   ```bash
   python server_app/main.py
   ```
   Then press `P` when prompted

2. **Start the mobile app:**
   ```bash
   npx expo start
   ```
   Scan the QR code with Expo Go app

3. **View on BOTH phone and computer:**
   - **Phone**: Live camera with real-time tracking overlays
   - **Computer**: Open `https://localhost:8000/web/monitor.html`
   - Both show the same processed video with tracking data
   - Updates happen simultaneously in real-time

**How it works:**
- Phone captures video and streams to API
- API processes frames (face recognition, object tracking, activity detection)
- Results broadcast to both phone app and web monitor
- You can view on phone, computer, or both at the same time!

## Camera Detection

The system automatically detects:

- **Index 0**: Usually the built-in laptop camera
- **Index 1-9**: USB cameras in order of connection
- **Resolution**: Detected automatically (e.g., 1280x720, 1920x1080)
- **FPS**: Frame rate capability

## Camera Properties

### Laptop Camera
- ✅ Always available on laptops
- ✅ Good for personal use
- ⚠️ Fixed position
- Resolution: Usually 720p or 1080p

### USB Camera
- ✅ Better quality options available
- ✅ Flexible positioning
- ✅ Can use multiple cameras
- ⚠️ Requires USB port
- Resolution: Up to 4K depending on model

### Phone Camera
- ✅ Wireless and portable
- ✅ High quality (modern phones have excellent cameras)
- ✅ Can move around freely
- ✅ Built-in display for monitoring
- ✅ Can view on computer monitor simultaneously
- ⚠️ Requires mobile app running
- Resolution: Typically 1080p or higher

## Switching Cameras

### During Runtime

To switch cameras while the system is running:

1. **Stop current stream:** Press `Ctrl+C`
2. **Restart:** `python server_app/main.py`
3. **Select different camera**

### Multiple Cameras

To use multiple cameras simultaneously:

1. **Run multiple instances:**
   ```bash
   # Terminal 1 - Laptop camera
   python server_app/main.py
   # Select camera 0
   
   # Terminal 2 - USB camera  
   python server_app/main.py
   # Select camera 1
   ```

2. **Each camera streams independently**
3. **View all streams on web monitor**

## Troubleshooting

### No Cameras Found

**Problem:** "No local cameras found"

**Solutions:**
- Check if camera is connected (USB cameras)
- Check if camera is enabled in system settings
- Try unplugging and replugging USB camera
- Restart computer
- Use phone camera as alternative

### Camera Already in Use

**Problem:** "Failed to open camera"

**Solutions:**
- Close other apps using the camera (Zoom, Skype, etc.)
- Stop other instances of the streamer
- Restart the camera streamer

### Poor Quality / Lag

**Problem:** Choppy video or low quality

**Solutions:**
- Use USB camera instead of built-in camera
- Reduce resolution in code (edit `server_app/main.py`)
- Check network connection (for phone camera)
- Close other bandwidth-heavy applications

### Phone Camera Not Working

**Problem:** Phone camera not streaming

**Solutions:**
- Ensure phone and computer are on same WiFi network
- Check API server is running (`python start_server.py`)
- Verify AUTH_TOKEN matches in `.env` file
- Restart mobile app
- Check firewall settings

## Advanced Configuration

### Change Resolution

Edit `server_app/main.py`:

```python
# Set camera properties for better quality
cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1920)   # Change to desired width
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 1080)  # Change to desired height
cap.set(cv2.CAP_PROP_FPS, 30)             # Change to desired FPS
```

### Change Streaming FPS

Edit `server_app/main.py`:

```python
target_fps = 15  # Change from 10 to 15 for smoother video
```

Higher FPS = smoother video but more CPU usage

### Change JPEG Quality

Edit `server_app/main.py`:

```python
_, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 95])  # 85 to 95
```

Higher quality = better image but larger file size

## Camera Comparison

| Feature | Laptop Camera | USB Camera | Phone Camera |
|---------|--------------|------------|--------------|
| Setup | ✅ Instant | ⚠️ Plug in | ⚠️ App required |
| Quality | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| Portability | ❌ Fixed | ⚠️ Wired | ✅ Wireless |
| Cost | ✅ Free | 💰 $20-200 | ✅ Free |
| Positioning | ❌ Limited | ✅ Flexible | ✅ Very flexible |
| Phone Display | ❌ No | ❌ No | ✅ Yes |
| Computer Monitor | ✅ Yes | ✅ Yes | ✅ Yes |
| Simultaneous View | Computer only | Computer only | ✅ Phone + Computer |

## Recommended Setup

### For Testing / Development
- Use **laptop camera** - quickest setup

### For Fixed Installation
- Use **USB camera** - better quality, flexible positioning

### For Mobile / Portable Use
- Use **phone camera** - wireless, high quality, view on both phone and computer

### For Professional Setup
- Use **multiple USB cameras** - cover different angles
- Or **phone camera** for portable monitoring

## Next Steps

After setting up your camera:

1. **Register faces:** `POST /api/v1/register` with photos
2. **View monitor:** Open `web/monitor.html` in browser
3. **Configure tracking:** Adjust motion detection sensitivity if needed
4. **Download YOLO model:** For object classification (see `api/CCTV_OBJECT_DETECTION.md`)
