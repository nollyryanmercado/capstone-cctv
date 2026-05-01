# Recording Management System

## Overview

The CCTV system now features a **fully automatic recording management system** with server-side storage, automatic uploads, and intelligent auto-stop functionality.

---

## ✨ Key Features

### 1. **Automatic Server-Side Storage**
- ✅ Recordings automatically uploaded to server
- ✅ No manual file management needed
- ✅ Centralized storage in `recordings/` folder
- ✅ Metadata tracking (timestamp, trigger, persons, duration)

### 2. **Intelligent Auto-Stop**
- ✅ Automatically stops recording after 10 seconds of no detections
- ✅ Saves storage space
- ✅ Only records relevant footage
- ✅ Prevents endless recordings

### 3. **Web-Based Management Interface**
- ✅ View all recordings in browser
- ✅ Play recordings directly
- ✅ Download recordings
- ✅ Delete individual or all recordings
- ✅ See metadata (persons detected, trigger reason, duration)

---

## 🎯 How It Works

### Recording Flow

```
1. Person detected → Auto-recording starts
2. Recording continues while person present
3. Person leaves frame → 10 second countdown starts
4. No detection for 10s → Recording stops automatically
5. Recording uploaded to server → Saved with metadata
6. View in Recordings Manager → Play/Download/Delete
```

### Auto-Stop Logic

```javascript
// Tracks last detection time
if (person detected) {
  lastDetectionTime = now
  continue recording
}

// Check if no detections for 10 seconds
if (now - lastDetectionTime > 10 seconds) {
  stop recording
  upload to server
}
```

---

## 📁 Server-Side Storage

### Directory Structure

```
recordings/
├── metadata.json                           # All recordings metadata
├── cctv-recording-2026-04-26T10-30-15.webm
├── cctv-recording-2026-04-26T14-20-30.webm
└── cctv-recording-2026-04-27T09-15-45.webm
```

### Metadata Format

```json
{
  "recordings": [
    {
      "filename": "cctv-recording-2026-04-26T10-30-15.webm",
      "timestamp": "2026-04-26T10:30:15.123Z",
      "trigger": "auto: registered person: John Doe",
      "duration": 45.5,
      "size": 12345678,
      "persons": ["John Doe"],
      "viewed": false
    }
  ]
}
```

---

## 🖥️ Recordings Manager Interface

### Access

**From Monitor:**
- Click "📁 Manage Recordings" button in top bar

**Direct URL:**
- `https://192.168.1.9:8000/web/recordings-manager.html`

### Features

#### Dashboard Stats
- **Total Recordings** - Count of all recordings
- **Total Size** - Combined size of all recordings
- **New** - Count of unviewed recordings

#### Recording Cards
Each recording shows:
- 📅 Timestamp
- ⏱️ Duration
- 💾 File size
- 🎯 Trigger reason (auto/manual)
- 👤 Persons detected
- 🏷️ Status badge (New/Viewed)

#### Actions
- **Play** - Click card to play in modal
- **Download** - Download to local computer
- **Delete** - Remove recording from server
- **Delete All** - Remove all recordings (with confirmation)

---

## 🎬 Using the System

### Auto Recording

1. **Enable auto-recording** in monitor page
   - ☑ Record when registered person detected
   - ☑ Record when any person detected

2. **Person enters frame**
   - Recording starts automatically
   - Indicator turns red: "⏺️ Recording"
   - Detection log shows trigger

3. **Person stays in frame**
   - Recording continues
   - Duration counter updates

4. **Person leaves frame**
   - 10 second countdown starts
   - If person returns, countdown resets
   - If no detection for 10s, recording stops

5. **Recording stops**
   - Automatically uploads to server
   - Indicator returns to gray
   - Log shows "Recording saved on server"

6. **View recording**
   - Click "📁 Manage Recordings"
   - See recording in list
   - Click to play

### Manual Recording

1. **Click "📹 Start Manual Recording"**
   - Recording starts immediately
   - No auto-stop (manual control)

2. **Click "⏹️ Stop Recording"**
   - Recording stops
   - Uploads to server

3. **View in Recordings Manager**

---

## 🔧 API Endpoints

### List Recordings
```
GET /api/v1/recordings/list

Response:
{
  "recordings": [...],
  "total": 10,
  "total_size": 123456789
}
```

### Download Recording
```
GET /api/v1/recordings/download/{filename}

Returns: video/webm file
```

### Delete Recording
```
DELETE /api/v1/recordings/delete/{filename}

Response:
{
  "message": "Recording deleted",
  "filename": "..."
}
```

### Delete All Recordings
```
POST /api/v1/recordings/delete-all

Response:
{
  "message": "All recordings deleted",
  "count": 10
}
```

### Upload Recording (WebSocket)
```
WS /ws/recording-upload

1. Send metadata (JSON)
2. Send video chunks (binary)
3. Send end marker
4. Receive completion confirmation
```

---

## 📊 Storage Management

### Disk Space

**Typical sizes:**
- 1 minute: ~5-10 MB
- 10 minutes: ~50-100 MB
- 1 hour: ~300-600 MB

**Recommendations:**
- Monitor disk space regularly
- Delete old recordings periodically
- Set up automatic cleanup (future feature)

### Cleanup Strategy

**Manual:**
1. Open Recordings Manager
2. Review old recordings
3. Delete unnecessary ones
4. Or use "Delete All" for fresh start

**Automatic (Future):**
- Auto-delete after X days
- Keep only last N recordings
- Delete when disk space low

---

## 🔒 Security & Privacy

### Access Control

**Current:**
- No authentication required
- Anyone on network can access

**Recommendations for Production:**
- Add authentication to API endpoints
- Require login for Recordings Manager
- Encrypt recordings at rest
- Use HTTPS for all connections

### Data Retention

**Considerations:**
- How long to keep recordings?
- Legal requirements?
- Storage capacity?
- Privacy regulations (GDPR, etc.)?

**Best Practices:**
- Define retention policy
- Delete after retention period
- Document deletion procedures
- Secure against unauthorized access

---

## 🐛 Troubleshooting

### Recording not uploading

**Symptoms:**
- Recording stops but not in manager
- "Upload failed" in log

**Solutions:**
1. Check API server is running (port 8080)
2. Verify network connection
3. Check server disk space
4. Review server logs for errors

**Fallback:**
- System downloads locally if upload fails
- Check browser Downloads folder

### Auto-stop not working

**Symptoms:**
- Recording continues indefinitely
- Doesn't stop when person leaves

**Solutions:**
1. Verify detection is working (check detection log)
2. Ensure person actually left frame
3. Wait full 10 seconds
4. Check browser console for errors

### Recordings Manager not loading

**Symptoms:**
- Blank page or loading forever
- "Failed to load recordings" error

**Solutions:**
1. Check API server is running
2. Verify API endpoint in code (192.168.1.9:8080)
3. Check browser console for CORS errors
4. Try refreshing page

### Recording playback issues

**Symptoms:**
- Video won't play
- Black screen
- No audio

**Solutions:**
1. Try different browser (Chrome recommended)
2. Download and play in VLC
3. Check file isn't corrupted (size > 0)
4. Verify WebM codec support

---

## 🚀 Future Enhancements

### Planned Features

1. **Search & Filter**
   - Search by person name
   - Filter by date range
   - Filter by trigger type

2. **Automatic Cleanup**
   - Auto-delete after X days
   - Keep only last N recordings
   - Disk space monitoring

3. **Cloud Backup**
   - Upload to cloud storage
   - Automatic backup
   - Redundancy

4. **Advanced Playback**
   - Speed control
   - Frame-by-frame
   - Annotations

5. **Alerts & Notifications**
   - Email on recording
   - SMS alerts
   - Push notifications

6. **Export & Sharing**
   - Export as MP4
   - Share via link
   - Generate reports

7. **Authentication**
   - User login
   - Role-based access
   - Audit logs

---

## 📝 Configuration

### Auto-Stop Delay

Change the delay before auto-stop:

```javascript
// In monitor.html
const NO_DETECTION_STOP_DELAY = 10000; // 10 seconds

// Change to 30 seconds:
const NO_DETECTION_STOP_DELAY = 30000;
```

### Upload Chunk Size

Adjust upload chunk size:

```javascript
// In monitor.html, uploadRecordingToServer()
const chunkSize = 64 * 1024; // 64KB

// Change to 128KB:
const chunkSize = 128 * 1024;
```

### Recordings Directory

Change server storage location:

```python
# In api/routes/recordings.py
RECORDINGS_DIR = Path("recordings")

# Change to custom path:
RECORDINGS_DIR = Path("/path/to/recordings")
```

---

## ✅ Summary

### What Changed

**Before:**
- ❌ Manual download to browser
- ❌ No centralized storage
- ❌ No management interface
- ❌ Recordings never stop automatically

**After:**
- ✅ Automatic server upload
- ✅ Centralized storage
- ✅ Web-based management
- ✅ Intelligent auto-stop
- ✅ Metadata tracking
- ✅ Easy playback/download/delete

### Benefits

1. **Automatic** - No manual file management
2. **Centralized** - All recordings in one place
3. **Intelligent** - Auto-stops when no detections
4. **Convenient** - Web-based interface
5. **Efficient** - Saves storage space
6. **Professional** - Production-ready system

---

## 🎉 Result

**You now have a fully automatic recording management system!**

- Recordings automatically saved to server
- Auto-stops after 10 seconds of no detections
- Easy-to-use web interface for management
- No manual file browsing needed
- Professional CCTV solution

**Ready for use!** 📹🚀

---

*Implementation Date: April 26, 2026*
