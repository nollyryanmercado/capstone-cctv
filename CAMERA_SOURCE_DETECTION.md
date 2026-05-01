# Camera Source Detection - Implementation Complete

## Overview
Mobile app now appears in the camera source dropdown when connected and streaming, showing the actual device name (e.g., "iPhone 13 Pro", "Samsung Galaxy S21").

## Changes Made

### 1. Mobile App - WebSocket Service (`services/WebSocketStreamService.ts`)
- Added `sourceName` parameter to constructor (defaults to "Phone")
- Added `isStreaming` parameter to constructor (defaults to false)
- Updated WebSocket connection URL to include `source_name` and `is_streaming` query parameters
- These parameters tell the API to register the phone as an active camera source

### 2. Mobile App - Camera View (`components/RealTimeCameraView.tsx`)
- Added `deviceName` prop to component interface
- Pass `deviceName` and `usePhoneCamera` flag to WebSocketStreamService constructor
- Service now registers with actual device name when streaming

### 3. Mobile App - Main App (`App.tsx`)
- Added `expo-device` import to get device information
- Get device name using `Device.modelName || Device.deviceName || Platform.OS Device`
- Pass device name to RealTimeCameraView component
- Examples: "iPhone 13 Pro", "Samsung Galaxy S21", "Pixel 6"

### 4. API - WebSocket Routes (`api/routes/websocket_recognition.py`)
- Updated `/ws/recognition/{client_id}` endpoint to accept `is_streaming` query parameter
- When `is_streaming=true`, register the client as an active camera source
- Added logic to handle streaming phones: receive frames, process them, broadcast results
- Non-streaming clients (receivers) just listen for results
- Sources are automatically removed when client disconnects

### 5. Server App - Camera Streamer (`server_app/main.py`)
- Updated `stream_local_camera()` to accept and use camera name
- Pass camera name in WebSocket URL as `source_name` query parameter
- Display camera name in console output
- Examples: "Built-in Camera", "Logitech C920", "HP Webcam"

## How It Works

### Laptop Camera Flow:
1. User starts `server_app/main.py`
2. Script detects camera name (e.g., "HP Webcam")
3. Connects to `/ws/stream?source_name=HP%20Webcam`
4. API registers source: `{id: "stream_123", name: "HP Webcam", type: "laptop"}`
5. Monitor dropdown shows: "💻 HP Webcam"

### Phone Camera Flow:
1. User opens mobile app in recognition mode with `usePhoneCamera={true}`
2. App gets device name (e.g., "iPhone 13 Pro")
3. Connects to `/ws/recognition/{client_id}?source_name=iPhone%2013%20Pro&is_streaming=true`
4. API registers source: `{id: "phone_client_123", name: "iPhone 13 Pro", type: "phone"}`
5. Monitor dropdown shows: "📱 iPhone 13 Pro"

### Monitor Display:
- Dropdown auto-refreshes every 3 seconds via `/api/v1/sources` endpoint
- Shows all active sources with actual device names
- Icons: 💻 for laptop/USB cameras, 📱 for phones
- Sources disappear when disconnected (10 second timeout)

## Testing

### Test Laptop Camera:
```bash
# Start API server
cd api
python -m uvicorn main:app --host 0.0.0.0 --port 8080

# Start camera streamer
python server_app/main.py

# Open monitor
# Navigate to https://localhost:8000/web/monitor.html
# Dropdown should show: "💻 [Your Camera Name]"
```

### Test Phone Camera:
```bash
# Start mobile app
npm start

# Open app on phone
# Go to "Live Monitor" screen
# Monitor dropdown should show: "📱 [Your Phone Model]"
```

## Device Name Detection

### Mobile (expo-device):
- iOS: "iPhone 13 Pro", "iPad Air"
- Android: "Samsung Galaxy S21", "Pixel 6"
- Fallback: "iOS Device", "Android Device"

### Laptop (platform-specific):
- Windows: Uses PowerShell WMI to get camera friendly names
- Linux: Reads from `/sys/class/video4linux/video{N}/name`
- macOS: Uses `system_profiler SPCameraDataType`
- Fallback: "Built-in Camera", "USB Camera 1", etc.

## Benefits
- Users see exactly which camera is streaming
- Easy to identify multiple phones or USB cameras
- Professional appearance with real device names
- Auto-detection eliminates manual configuration
