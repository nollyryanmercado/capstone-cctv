# Auto Recording Feature

## Overview

The monitor page now includes an automatic recording feature that can save video feeds when specific conditions are met. This is useful for security monitoring and evidence collection.

---

## Features

### ✅ Auto Recording Modes

1. **Record when registered person detected**
   - Automatically starts recording when a known/registered person is identified
   - Useful for tracking specific individuals
   - Default: **Enabled**

2. **Record when any person detected**
   - Automatically starts recording when any person enters the frame
   - Useful for general security monitoring
   - Default: **Disabled**

### ✅ Manual Recording

- Start/stop recording manually at any time
- Independent of auto-recording settings
- Full control over recording duration

### ✅ Recording Indicator

- **⏺️ Not Recording** (gray) - No recording active
- **⏺️ Recording** (red) - Recording in progress
- Real-time duration and chunk count display

---

## User Interface

### Recording Controls Section

```
┌─────────────────────────────────────────────┐
│ Auto Recording          ⏺️ Not Recording    │
├─────────────────────────────────────────────┤
│ ☑ Record when registered person detected   │
│ ☐ Record when any person detected          │
│                                             │
│ Auto-record: Registered persons only       │
│                                             │
│ [📹 Start Manual Recording]                │
│                                             │
│ Duration: 00:00 | 0 chunks                 │
└─────────────────────────────────────────────┘
```

### When Recording

```
┌─────────────────────────────────────────────┐
│ Auto Recording          ⏺️ Recording        │
├─────────────────────────────────────────────┤
│ ☑ Record when registered person detected   │
│ ☐ Record when any person detected          │
│                                             │
│ Auto-record: Registered persons only       │
│                                             │
│ [⏹️ Stop Recording]                         │
│                                             │
│ Duration: 01:23 | 83 chunks                │
└─────────────────────────────────────────────┘
```

---

## How It Works

### Auto Recording Logic

```javascript
// Check every detection frame
if (registered person detected && auto-record-registered enabled) {
  → Start recording
}

if (any person detected && auto-record-any enabled) {
  → Start recording
}
```

### Recording Process

1. **Detection** - System detects person/face
2. **Check Settings** - Verify auto-record settings
3. **Start Recording** - Begin capturing video stream
4. **Continue** - Record until manually stopped
5. **Save** - Download recording as .webm file

---

## Usage

### Enable Auto Recording

**For Registered Persons Only:**
1. Check ☑ "Record when registered person detected"
2. Uncheck ☐ "Record when any person detected"
3. Status shows: "Auto-record: Registered persons only"

**For Any Person:**
1. Check ☑ "Record when any person detected"
2. Status shows: "Auto-record: Any person detected"

**For Both:**
1. Check both options
2. Status shows: "Auto-record: Registered persons OR any person"

**Disable Auto Recording:**
1. Uncheck both options
2. Status shows: "Auto-recording disabled"

### Manual Recording

**Start:**
1. Click "📹 Start Manual Recording"
2. Indicator turns red: "⏺️ Recording"
3. Timer starts counting

**Stop:**
1. Click "⏹️ Stop Recording"
2. Recording automatically downloads
3. Indicator returns to gray: "⏺️ Not Recording"

---

## Recording Output

### File Format

- **Format:** WebM (VP8 video + Opus audio)
- **Extension:** .webm
- **Compatibility:** Playable in Chrome, Firefox, VLC, etc.

### File Naming

```
cctv-recording-YYYY-MM-DDTHH-MM-SS.webm
```

**Example:**
```
cctv-recording-2026-04-26T10-30-15.webm
```

### File Location

- Downloads to browser's default download folder
- Typically: `C:\Users\[Username]\Downloads\` (Windows)
- Or: `~/Downloads/` (Mac/Linux)

---

## Technical Details

### MediaRecorder API

```javascript
// Create recorder from video stream
const stream = remoteVideo.srcObject;
const options = { mimeType: 'video/webm;codecs=vp8,opus' };
mediaRecorder = new MediaRecorder(stream, options);

// Collect data every second
mediaRecorder.start(1000);

// Save on stop
mediaRecorder.onstop = () => {
  const blob = new Blob(recordedChunks, { type: 'video/webm' });
  // Download blob as file
};
```

### Auto Recording Trigger

```javascript
function checkAutoRecording(result) {
  // Check for registered persons
  if (autoRecordRegistered) {
    const registeredPersons = result.tracked_objects.filter(obj => 
      obj.has_face && obj.name && obj.name !== 'Unknown'
    );
    if (registeredPersons.length > 0) {
      startRecording(`auto: registered person: ${registeredPersons[0].name}`);
    }
  }
  
  // Check for any person
  if (autoRecordAny) {
    const anyPerson = result.tracked_objects.some(obj => 
      obj.category === 'human'
    );
    if (anyPerson) {
      startRecording('auto: person detected');
    }
  }
}
```

### Recording State

```javascript
// State variables
let mediaRecorder = null;
let recordedChunks = [];
let isRecording = false;
let recordingStartTime = null;
let recordingTimer = null;
```

---

## Browser Compatibility

### Supported Browsers

- ✅ Chrome 49+ (Full support)
- ✅ Edge 79+ (Chromium-based)
- ✅ Firefox 29+ (Full support)
- ✅ Opera 36+ (Full support)
- ⚠️ Safari 14.1+ (Limited codec support)

### Codec Support

**Primary:** `video/webm;codecs=vp8,opus`
- Best compatibility
- Good quality
- Efficient compression

**Fallback:** `video/webm`
- Used if primary not supported
- Browser chooses codecs

---

## Performance Impact

### CPU Usage
- **Encoding:** ~5-10% CPU (depends on resolution)
- **Detection:** No additional impact
- **Total:** Acceptable for monitoring

### Memory Usage
- **Chunks:** ~1 MB per minute (approximate)
- **Buffer:** Cleared on save
- **Total:** Minimal impact

### Storage
- **File size:** ~5-10 MB per minute (depends on quality)
- **1 hour:** ~300-600 MB
- **Recommendation:** Monitor disk space

---

## Best Practices

### For Security Monitoring

1. **Enable "Record when any person detected"**
   - Captures all intrusions
   - No missed events

2. **Monitor disk space**
   - Recordings can be large
   - Clean up old files regularly

3. **Test recording quality**
   - Verify playback works
   - Check audio is captured

### For Specific Person Tracking

1. **Enable "Record when registered person detected"**
   - Only records known individuals
   - Reduces storage usage

2. **Register persons first**
   - Add faces to known_faces folder
   - Verify recognition works

3. **Review recordings**
   - Check identification accuracy
   - Adjust confidence thresholds if needed

### For Manual Control

1. **Disable auto-recording**
   - Uncheck both options
   - Use manual button only

2. **Start before event**
   - Begin recording before expected activity
   - Ensures full capture

3. **Stop after event**
   - Continue recording briefly after
   - Captures complete context

---

## Troubleshooting

### Recording Not Starting

**Check:**
1. Video stream is connected (green indicator)
2. Auto-record settings are enabled
3. Person is actually detected (check detection feed)
4. Browser supports MediaRecorder API

**Solutions:**
- Refresh page and reconnect
- Try manual recording first
- Check browser console for errors
- Update browser to latest version

### Recording File Not Downloading

**Check:**
1. Browser download permissions
2. Disk space available
3. Download folder accessible

**Solutions:**
- Allow downloads in browser settings
- Free up disk space
- Check antivirus isn't blocking

### Recording Quality Poor

**Causes:**
- Low video resolution
- Network bandwidth issues
- CPU overload

**Solutions:**
- Improve camera quality
- Use wired connection
- Close other applications
- Reduce detection frame rate

### Recording File Won't Play

**Causes:**
- Incomplete recording (stopped too early)
- Codec not supported by player
- Corrupted file

**Solutions:**
- Use VLC Media Player (supports WebM)
- Try different media player
- Re-record with longer duration
- Check browser console for errors

---

## Security & Privacy

### Data Storage

- ⚠️ Recordings saved locally only
- ⚠️ No server-side storage by default
- ⚠️ User responsible for file security

### Privacy Considerations

- 🔒 Inform people they may be recorded
- 🔒 Comply with local recording laws
- 🔒 Secure recorded files appropriately
- 🔒 Delete recordings when no longer needed

### Legal Compliance

**Important:** Recording people may be subject to legal restrictions:
- Check local laws and regulations
- Obtain consent where required
- Post visible recording notices
- Implement data retention policies

**This is a POC for educational purposes. Not for production use without proper legal review.**

---

## Future Enhancements

Possible improvements:

1. **Cloud Upload**
   - Automatic upload to cloud storage
   - Backup recordings
   - Remote access

2. **Motion Detection Recording**
   - Start recording on motion
   - Stop when motion ends
   - Save storage space

3. **Scheduled Recording**
   - Record during specific hours
   - Business hours only
   - Night mode

4. **Recording Management**
   - View recorded files
   - Delete old recordings
   - Search by date/person

5. **Advanced Settings**
   - Video quality selection
   - Frame rate control
   - Audio on/off toggle

6. **Alerts**
   - Email notification on recording
   - SMS alerts
   - Push notifications

---

## API Reference

### Functions

**updateRecordingSettings()**
- Updates auto-recording settings from checkboxes
- Updates status display

**startRecording(reason)**
- Starts recording with given reason
- Parameters: `reason` (string) - 'manual', 'auto: registered person', etc.

**stopRecording()**
- Stops current recording
- Triggers save automatically

**saveRecording()**
- Creates blob from chunks
- Downloads as .webm file
- Cleans up resources

**startManualRecording()**
- Wrapper for manual recording start
- Called by button click

**updateRecordingTimer()**
- Updates duration display
- Called every second while recording

**checkAutoRecording(result)**
- Checks if auto-recording should start
- Called on every detection result
- Parameters: `result` (object) - Detection result

### State Variables

```javascript
let mediaRecorder = null;        // MediaRecorder instance
let recordedChunks = [];         // Array of recorded data chunks
let isRecording = false;         // Recording active flag
let autoRecordRegistered = true; // Auto-record registered persons
let autoRecordAny = false;       // Auto-record any person
let recordingStartTime = null;   // Recording start timestamp
let recordingTimer = null;       // Timer interval ID
```

---

## Summary

✅ **Recording feature is now fully functional!**

**Key Features:**
- Auto-record on registered person detection
- Auto-record on any person detection
- Manual recording control
- Real-time duration display
- Automatic file download
- WebM format with audio

**Use Cases:**
- Security monitoring
- Evidence collection
- Person tracking
- Event documentation

**Ready to use!** 🎥

---

*Implementation Date: April 26, 2026*
