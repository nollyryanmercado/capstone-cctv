# GuardianEye CCTV System - Complete Guide

## 🎯 System Overview

A complete WebRTC-based CCTV monitoring system with:
- ✅ Real-time face detection and recognition
- ✅ Automatic recording with intelligent auto-stop
- ✅ Server-side recording storage
- ✅ Web-based recordings management
- ✅ Audio support
- ✅ Multi-camera support

---

## 🚀 Quick Start

### 1. Start All Services

```bash
start-all.bat
```

This starts:
- **API Server** (Port 8080) - Backend processing
- **HTTPS Web Server** (Port 8000) - Main web interface
- **HTTP Web Server** (Port 8888) - Mobile access

### 2. Open Camera Page

**Desktop/Laptop:**
```
https://192.168.1.9:8000/web/
```

**Mobile:**
```
http://192.168.1.9:8888/web/
```

- Allow camera and microphone access
- Camera will start streaming via WebRTC

### 3. Open Monitor Page

```
https://192.168.1.9:8000/web/monitor.html
```

- Click "Connect" button
- Select camera source from dropdown
- View live detection with bounding boxes

### 4. Enable Auto-Recording

In monitor page:
- ☑ Record when registered person detected
- ☑ Record when any person detected

Recording will start automatically when conditions are met!

---

## 📹 Recording System

### Auto-Recording Features

**1. Automatic Start**
- Starts when registered person detected (if enabled)
- Starts when any person detected (if enabled)
- Manual start button available

**2. Intelligent Auto-Stop**
- Monitors for detections continuously
- Stops recording after **10 seconds** of no detections
- Resets countdown if person returns
- Saves storage space automatically

**3. Automatic Server Upload**
- Uploads to server immediately after stopping
- No manual file management needed
- Falls back to local download if upload fails

**4. Web-Based Management**
- Click "📁 Manage Recordings" button
- View all recordings in grid layout
- Play, download, or delete recordings
- See who was detected in each recording

---

## 🎬 How Auto-Stop Works

```
Person detected → lastDetectionTime = now
                  Recording continues
                  
Person leaves   → No detections
                  Timer starts counting
                  
5 seconds       → Still no detections
                  Timer continues
                  
10 seconds      → Auto-stop triggered
                  Recording stops
                  Upload to server
                  
Person returns  → lastDetectionTime = now
(before 10s)      Timer resets
                  Recording continues
```

### Technical Details

- **Detection Check**: Every 500ms
- **Auto-Stop Delay**: 10 seconds (10,000ms)
- **Timer Reset**: Immediate on new detection
- **Upload**: Automatic via WebSocket

---

## 📊 Recordings Manager

### Access

**From Monitor:**
- Click "📁 Manage Recordings" button

**Direct URL:**
```
https://192.168.1.9:8000/web/recordings-manager.html
```

### Features

**Dashboard Stats:**
- Total recordings count
- Total storage used
- Unviewed recordings count

**Recording Cards:**
- 📅 Date & time
- ⏱️ Duration
- 💾 File size
- 🎯 Trigger type (auto/manual)
- 👤 Persons detected
- 🏷️ New/Viewed badge

**Actions:**
- ▶️ Play in modal
- 💾 Download to computer
- 🗑️ Delete from server
- 🗑️ Delete All (bulk delete)

---

## 🔧 Configuration

### API Endpoint

Default: `http://192.168.1.9:8080`

Change in:
- Monitor page: Settings section
- Recordings manager: API endpoint input

### Recording Settings

**Auto-Record Registered:**
- Records when known person detected
- Requires face recognition match
- Default: ON

**Auto-Record Any:**
- Records when any person detected
- No recognition required
- Default: OFF

**Manual Recording:**
- Always available
- No auto-stop (manual stop only)
- Useful for testing

---

## 📁 File Structure

```
project/
├── api/
│   ├── main.py                    # API server
│   ├── routes/
│   │   ├── recordings.py          # Recording management API
│   │   ├── webrtc_p2p.py          # WebRTC signaling
│   │   └── ...
│   └── services/
│       └── cctv_processor.py      # Detection engine
├── web/
│   ├── index.html                 # Camera page
│   ├── monitor.html               # Monitor page
│   └── recordings-manager.html    # Recordings viewer
├── recordings/                    # Server-side storage
│   ├── metadata.json              # Recording metadata
│   └── *.webm                     # Video files
└── start-all.bat                  # Startup script
```

---

## 🎯 Usage Scenarios

### Scenario 1: Home Security

**Setup:**
- Enable "Record when any person detected"
- Leave monitor running

**Result:**
- Records anyone who enters
- Auto-stops when they leave
- Review recordings later

### Scenario 2: Office Monitoring

**Setup:**
- Register employees' faces
- Enable "Record when registered person detected"

**Result:**
- Records only known employees
- Ignores visitors (unless enabled)
- Track employee presence

### Scenario 3: Manual Recording

**Setup:**
- Disable auto-recording
- Use manual controls

**Result:**
- Full control over recording
- No auto-stop
- Manual stop required

---

## 🔍 Detection Features

### Face Recognition

**Registered Persons:**
- Green bounding box
- Name displayed
- Confidence percentage
- Triggers auto-recording (if enabled)

**Unknown Persons:**
- Red bounding box
- "Unknown" label
- Confidence percentage
- May trigger recording (if "any person" enabled)

### Object Tracking

**Tracked Objects:**
- Cyan bounding box
- Track ID number
- Object type (human/animal/object)
- Activity detection
- Face matching

### Detection Feed

**Smart Logging:**
- New detections logged immediately
- Identity changes logged
- Activity changes logged
- Periodic updates (3s cooldown)
- Prevents log spam

**Entry Types:**
- 👤 Person detected
- ✅ Identified as [Name]
- → Activity change
- 🐾 Animal detected

---

## 📊 Statistics

### Live Stats Panel

- **FPS**: Detection frame rate
- **Latency**: Processing time
- **Faces**: Number of faces detected
- **Frames**: Total frames processed
- **Audio**: Audio status indicator

### Recording Info

- **Duration**: Real-time timer
- **Chunks**: Buffer status
- **Status**: Recording/Not Recording
- **Trigger**: Auto/Manual

---

## 🎨 User Interface

### Monitor Page

**Top Bar:**
- Brand logo
- Connection status
- Camera source selector
- Connect/Disconnect buttons
- Open Camera button
- Manage Recordings button

**Main Content:**
- Live video with bounding boxes
- Fullscreen toggle
- Audio controls (mute, volume)
- Stats panel
- Detected faces list
- Recording controls
- Detection feed
- Settings
- System log

### Recordings Manager

**Header:**
- Dashboard stats
- API endpoint input
- Refresh button

**Grid Layout:**
- Recording cards
- Hover effects
- Status badges
- Action buttons

**Modal Player:**
- Video playback
- Playback controls
- Recording details
- Close button

---

## ⚙️ Technical Details

### WebRTC Architecture

**Camera Page:**
- Captures video/audio via getUserMedia
- Creates RTCPeerConnection
- Sends offer to signaling server
- Streams to monitor

**Monitor Page:**
- Receives video/audio via RTCPeerConnection
- Displays in video element
- Captures frames for detection
- Sends frames to detection API

**Signaling Server:**
- WebSocket-based
- Manages peer connections
- Routes offers/answers/ICE candidates
- Tracks connected cameras

### Detection Pipeline

1. **Frame Capture** (500ms interval)
   - Capture from video element
   - Convert to JPEG
   - Send to detection API

2. **Detection Processing**
   - YOLO object detection
   - Face detection
   - Face recognition
   - Activity detection
   - Object tracking

3. **Result Rendering**
   - Draw bounding boxes
   - Display labels
   - Update stats
   - Log detections

### Recording Pipeline

1. **Start Recording**
   - Create MediaRecorder
   - Capture video/audio stream
   - Collect chunks (1s intervals)
   - Start timer

2. **Monitor Detections**
   - Track lastDetectionTime
   - Check every 500ms
   - Reset on new detection
   - Stop after 10s of no detections

3. **Stop Recording**
   - Stop MediaRecorder
   - Create blob from chunks
   - Upload to server via WebSocket
   - Fallback to local download

4. **Server Storage**
   - Save to recordings/ folder
   - Update metadata.json
   - Track persons detected
   - Calculate duration

---

## 🐛 Troubleshooting

### Recording Won't Stop

**Symptoms:**
- Recording continues indefinitely
- No auto-stop after person leaves

**Solutions:**
1. Check detection is working (detection feed)
2. Verify person completely left frame
3. Wait full 10 seconds
4. Check browser console for errors
5. Refresh page and try again

### Upload Fails

**Symptoms:**
- "Upload failed" in log
- File downloads to browser instead

**Solutions:**
1. Check API server is running (port 8080)
2. Verify network connection
3. Check server disk space
4. Review server console for errors
5. Check recordings/ folder permissions

### Recordings Manager Empty

**Symptoms:**
- "Failed to load recordings"
- No recordings shown

**Solutions:**
1. Check API endpoint is correct
2. Verify API server is running
3. Check browser console for CORS errors
4. Try refreshing page
5. Verify recordings/ folder exists

### Detection Not Working

**Symptoms:**
- No bounding boxes
- No detection feed entries
- Stats show 0 faces

**Solutions:**
1. Check camera is streaming (video visible)
2. Verify detection service connected (system log)
3. Check lighting conditions
4. Ensure person is clearly visible
5. Review API server logs

---

## 📈 Performance

### Resource Usage

**Browser:**
- ~100-200 MB RAM
- ~5-10% CPU (detection)
- ~1-2 Mbps network (video)

**Server:**
- ~500 MB RAM (with models loaded)
- ~20-30% CPU (detection)
- ~5-10 MB/min storage (recordings)

### Optimization Tips

1. **Reduce Detection Frequency**
   - Change 500ms to 1000ms
   - Lower CPU usage
   - Slightly delayed detection

2. **Lower Video Quality**
   - Reduce camera resolution
   - Lower bandwidth usage
   - Faster processing

3. **Delete Old Recordings**
   - Use "Delete All" regularly
   - Free up disk space
   - Maintain performance

---

## 🔒 Security Notes

### Authentication

- Bearer token required for API
- Token in .env file
- Change default token in production

### Network

- HTTPS for secure communication
- WebRTC peer-to-peer encryption
- Local network only (no internet exposure)

### Storage

- Recordings stored locally on server
- No cloud upload
- Manual deletion required

---

## 📝 API Endpoints

### Recording Management

**List Recordings:**
```
GET /api/v1/recordings/list
```

**Download Recording:**
```
GET /api/v1/recordings/download/{filename}
```

**Delete Recording:**
```
DELETE /api/v1/recordings/delete/{filename}
```

**Delete All:**
```
POST /api/v1/recordings/delete-all
```

**Upload Recording:**
```
WebSocket: /ws/recording-upload
```

### WebRTC Signaling

**Signaling Server:**
```
WebSocket: /api/v1/ws/webrtc-signaling
```

**Detection Service:**
```
WebSocket: /api/v1/ws/webrtc-detection
```

---

## 🎉 Success Checklist

- [ ] All services running
- [ ] Camera streaming
- [ ] Monitor connected
- [ ] Detection working
- [ ] Auto-recording enabled
- [ ] Recording starts on detection
- [ ] Recording stops after 10s
- [ ] Upload to server successful
- [ ] Recordings visible in manager
- [ ] Play/Download/Delete working
- [ ] No errors in console

---

## 📚 Additional Resources

- `TESTING_AUTO_FEATURES.md` - Detailed testing guide
- `AUTO_RECORDING_SUMMARY.md` - Quick summary
- `RECORDING_MANAGEMENT.md` - Full recording system docs
- `AUDIO_SUPPORT.md` - Audio implementation details
- `WEBRTC_WITHOUT_AUDIO.md` - WebRTC setup guide

---

## 🆘 Support

### Common Issues

1. **Camera not detected**
   - Check camera permissions
   - Try different browser
   - Restart services

2. **Monitor won't connect**
   - Check API server running
   - Verify endpoint URL
   - Check network connection

3. **Recording not starting**
   - Enable auto-recording
   - Check detection working
   - Verify person in frame

4. **Upload failing**
   - Check server running
   - Verify disk space
   - Check network

### Debug Mode

Enable debug logging:

```javascript
// In monitor.html, add:
console.log('Last detection:', lastDetectionTime);
console.log('Time since:', Date.now() - lastDetectionTime);
console.log('Should stop:', timeSinceLastDetection >= NO_DETECTION_STOP_DELAY);
```

---

## 🎯 Summary

**What You Have:**
- Complete CCTV monitoring system
- Real-time face recognition
- Automatic recording with intelligent auto-stop
- Server-side storage with web management
- Audio support
- Multi-camera support

**What It Does:**
- Detects and recognizes faces
- Records automatically when configured
- Stops recording after 10s of no detections
- Uploads recordings to server
- Provides web interface for management

**How to Use:**
1. Start services
2. Open camera page
3. Open monitor page
4. Enable auto-recording
5. Let it run!

**Result:**
Professional CCTV system ready for use! 🎉

---

*Last Updated: April 26, 2026*
*Version: 2.0*
