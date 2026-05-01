# Recording Feature - Quick Summary

## 🎯 What's New?

The monitor page now has **automatic recording** that saves video when specific conditions are met!

---

## ✨ Features

### 1. Auto Recording Modes

**Record when registered person detected** (Default: ON)
- Automatically starts recording when a known person is identified
- Example: John Doe enters frame → Recording starts

**Record when any person detected** (Default: OFF)
- Automatically starts recording when any person enters frame
- Example: Unknown person enters → Recording starts

### 2. Manual Recording

- Click "📹 Start Manual Recording" to record anytime
- Click "⏹️ Stop Recording" to stop and save
- Full control over when to record

### 3. Recording Indicator

- **⏺️ Not Recording** (gray) - No recording
- **⏺️ Recording** (red) - Recording in progress
- Shows duration and chunk count

---

## 🎥 How to Use

### Enable Auto Recording

**For registered persons only:**
```
☑ Record when registered person detected
☐ Record when any person detected
```

**For any person:**
```
☐ Record when registered person detected
☑ Record when any person detected
```

**For both:**
```
☑ Record when registered person detected
☑ Record when any person detected
```

### Manual Recording

1. Click "📹 Start Manual Recording"
2. Recording starts (indicator turns red)
3. Click "⏹️ Stop Recording" when done
4. File automatically downloads

---

## 💾 Recording Output

**Format:** WebM (video + audio)  
**Filename:** `cctv-recording-2026-04-26T10-30-15.webm`  
**Location:** Browser's download folder  
**Playback:** Chrome, Firefox, VLC, etc.

---

## 📊 What Changed?

### Removed
- ❌ "Pose / Action" section (not needed)

### Added
- ✅ "Auto Recording" section with controls
- ✅ Recording indicator
- ✅ Duration timer
- ✅ Auto-record on registered person
- ✅ Auto-record on any person
- ✅ Manual recording button

---

## 🎬 Use Cases

### Security Monitoring
- Enable "Record when any person detected"
- Captures all intrusions automatically
- Review recordings later

### Person Tracking
- Enable "Record when registered person detected"
- Only records specific individuals
- Saves storage space

### Manual Control
- Disable auto-recording
- Use manual button only
- Full control over recording

---

## ⚠️ Important Notes

### Storage
- Recordings: ~5-10 MB per minute
- 1 hour: ~300-600 MB
- Monitor disk space!

### Privacy
- Inform people they may be recorded
- Comply with local recording laws
- Secure recorded files
- Delete when no longer needed

### Browser Support
- ✅ Chrome, Edge, Firefox, Opera
- ⚠️ Safari (limited codec support)

---

## 🔧 Troubleshooting

### Recording not starting?
- Check video is connected (green indicator)
- Verify auto-record settings enabled
- Ensure person is detected (check detection feed)

### File not downloading?
- Check browser download permissions
- Verify disk space available
- Allow downloads in browser settings

### File won't play?
- Use VLC Media Player
- Try different media player
- Check file isn't corrupted

---

## ✅ Summary

**Before:** No recording capability  
**After:** Auto + manual recording with smart triggers

**Result:** Complete monitoring solution! 🎉

---

*See RECORDING_FEATURE.md for full technical details*
