# How to View CCTV Recordings

## 📁 Where are recordings saved?

Recordings are automatically saved to your browser's **Downloads folder**:

- **Windows:** `C:\Users\[YourName]\Downloads\`
- **Mac:** `~/Downloads/`
- **Linux:** `~/Downloads/`

**Filename format:** `cctv-recording-YYYY-MM-DDTHH-MM-SS.webm`

**Example:** `cctv-recording-2026-04-26T10-30-15.webm`

---

## 🎬 How to play recordings

### Method 1: Double-Click (Easiest)

1. Open your Downloads folder
2. Find the recording file
3. Double-click it
4. It opens in your default video player

**Pros:** Quick and easy  
**Cons:** Depends on default player

---

### Method 2: VLC Media Player (Recommended)

**Why VLC?**
- ✅ Plays all video formats
- ✅ Free and open-source
- ✅ Available for Windows, Mac, Linux
- ✅ Best WebM support

**Steps:**

1. **Download VLC** (if not installed)
   - Visit: https://www.videolan.org/
   - Download for your OS
   - Install

2. **Play recording**
   - Right-click the recording file
   - Select "Open with VLC Media Player"
   - Video plays with full controls

**Pros:** Best compatibility, reliable  
**Cons:** Requires installation

---

### Method 3: Browser Player (Built-in)

**Use the recordings viewer page:**

1. **Open viewer page**
   - Click "📁 View Recordings" button in monitor
   - Or visit: `https://192.168.1.9:8000/web/recordings.html`

2. **Load recording**
   - Drag & drop recording file onto the page
   - Or click the drop zone to select file

3. **Play**
   - Video plays automatically in browser
   - Full playback controls available
   - Shows file info (size, duration, etc.)

**Pros:** No installation needed, convenient  
**Cons:** Limited to browser capabilities

---

### Method 4: Chrome/Firefox Browser

**Direct drag & drop:**

1. Open Chrome or Firefox
2. Drag recording file into browser window
3. Video plays in browser tab

**Pros:** Very quick  
**Cons:** Basic controls only

---

## 🎥 Recordings Viewer Page

### Features

- **Drag & Drop:** Drop recording files to play
- **File Info:** Shows filename, size, type, duration
- **Playback Controls:** Play, pause, seek, volume
- **Download:** Re-download recording if needed
- **Instructions:** Built-in help for viewing recordings

### Access

**From Monitor:**
- Click "📁 View Recordings" button in top bar

**Direct URL:**
- `https://192.168.1.9:8000/web/recordings.html`

### Screenshot

```
┌─────────────────────────────────────────┐
│     📹 CCTV Recordings Viewer           │
│     View and play your recorded footage │
├─────────────────────────────────────────┤
│                                         │
│  📁 Where are my recordings?            │
│  Downloads folder: C:\Users\...\        │
│                                         │
│  🎬 How to play recordings              │
│  • Double-click file                    │
│  • Use VLC Media Player                 │
│  • Drag & drop below                    │
│                                         │
│  ┌───────────────────────────────────┐ │
│  │         📁                         │ │
│  │  Drag & Drop Recording Here       │ │
│  │  or click to select file          │ │
│  └───────────────────────────────────┘ │
│                                         │
│  [Video Player appears here]            │
│                                         │
└─────────────────────────────────────────┘
```

---

## 📊 File Information

### Format Details

- **Container:** WebM
- **Video Codec:** VP8
- **Audio Codec:** Opus
- **Extension:** .webm

### File Size

- **Approximate:** 5-10 MB per minute
- **1 hour:** ~300-600 MB
- **Depends on:** Video quality, motion, audio

### Compatibility

**Plays in:**
- ✅ VLC Media Player
- ✅ Chrome browser
- ✅ Firefox browser
- ✅ Edge browser
- ✅ Opera browser
- ⚠️ Windows Media Player (may need codec)
- ⚠️ QuickTime (may need plugin)

---

## 🔧 Troubleshooting

### Recording file won't play

**Problem:** File doesn't open or shows error

**Solutions:**
1. Use VLC Media Player (most reliable)
2. Try opening in Chrome/Firefox browser
3. Check file isn't corrupted (size > 0 bytes)
4. Verify file extension is .webm

### No sound in recording

**Problem:** Video plays but no audio

**Solutions:**
1. Check volume isn't muted in player
2. Verify audio was enabled during recording
3. Check system audio settings
4. Try different player (VLC recommended)

### File is very large

**Problem:** Recording file is huge

**Explanation:**
- Normal: ~5-10 MB per minute
- 1 hour = ~300-600 MB
- High motion = larger file

**Solutions:**
- This is expected for video files
- Compress using video editing software if needed
- Delete old recordings to free space

### Can't find recording file

**Problem:** Recording saved but can't find it

**Solutions:**
1. Check Downloads folder
2. Search for "cctv-recording" in file explorer
3. Sort Downloads by date (newest first)
4. Check browser's download history
5. Verify recording actually completed

---

## 💡 Tips

### Organizing Recordings

**Create folders:**
```
Downloads/
  └── CCTV-Recordings/
      ├── 2026-04-26/
      │   ├── cctv-recording-2026-04-26T10-30-15.webm
      │   └── cctv-recording-2026-04-26T14-20-30.webm
      └── 2026-04-27/
          └── cctv-recording-2026-04-27T09-15-45.webm
```

**Benefits:**
- Easy to find recordings
- Organized by date
- Prevents clutter

### Renaming Files

**Original:** `cctv-recording-2026-04-26T10-30-15.webm`

**Rename to:** `John-Doe-Detected-2026-04-26.webm`

**Benefits:**
- Easier to identify
- Searchable by name
- More descriptive

### Backup Important Recordings

**Options:**
1. Copy to external drive
2. Upload to cloud storage (Google Drive, Dropbox)
3. Burn to DVD/Blu-ray
4. Network storage (NAS)

**Recommendation:** Keep backups of important evidence

---

## 🎬 Video Editing (Optional)

### Trim Recording

**Tools:**
- VLC Media Player (built-in trimming)
- Windows Video Editor (Windows 10/11)
- iMovie (Mac)
- OpenShot (Free, cross-platform)

**Steps (VLC):**
1. Open recording in VLC
2. View → Advanced Controls
3. Click record button at desired start
4. Click record button again at desired end
5. Trimmed clip saved to Videos folder

### Convert Format

**Why convert?**
- Better compatibility
- Smaller file size
- Different device requirements

**Tools:**
- HandBrake (Free, recommended)
- VLC Media Player
- FFmpeg (command-line)

**Common conversions:**
- WebM → MP4 (better compatibility)
- WebM → AVI (older systems)
- WebM → MOV (Mac/iPhone)

---

## 📱 Viewing on Mobile

### Transfer to Phone

**Methods:**
1. **USB Cable:** Copy file to phone storage
2. **Cloud:** Upload to Google Drive/Dropbox, download on phone
3. **Email:** Email file to yourself (if small)
4. **Network:** Use file sharing app

### Play on Phone

**Apps:**
- VLC for Mobile (iOS/Android)
- MX Player (Android)
- Default video player

---

## 🔒 Security & Privacy

### Protecting Recordings

**Recommendations:**
1. **Encrypt sensitive recordings**
   - Use 7-Zip with password
   - Or BitLocker (Windows)
   - Or FileVault (Mac)

2. **Secure storage location**
   - Don't leave in Downloads
   - Move to secure folder
   - Set folder permissions

3. **Delete when no longer needed**
   - Don't keep indefinitely
   - Follow data retention policy
   - Secure deletion (shift+delete)

### Legal Considerations

⚠️ **Important:**
- Recordings may contain personal data
- Subject to privacy laws (GDPR, etc.)
- Obtain consent where required
- Implement retention policies
- Secure against unauthorized access

---

## ✅ Quick Reference

### Where to find recordings
→ Downloads folder

### Best way to play
→ VLC Media Player

### Built-in viewer
→ Click "📁 View Recordings" button

### File format
→ .webm (WebM video)

### Typical file size
→ ~5-10 MB per minute

### Compatibility
→ VLC, Chrome, Firefox, Edge

---

## 🆘 Need Help?

### Common Questions

**Q: Where exactly is my Downloads folder?**  
A: Windows: Press Win+R, type `shell:downloads`, press Enter

**Q: Can I change where recordings are saved?**  
A: Not directly from browser. Move files after download.

**Q: How long can I record?**  
A: Until you stop or run out of disk space.

**Q: Can I record without audio?**  
A: Currently no, but you can mute the video after recording.

**Q: Are recordings stored on the server?**  
A: No, only saved locally to your computer.

---

## 🎉 Summary

**To view recordings:**

1. **Easiest:** Double-click file in Downloads folder
2. **Best:** Use VLC Media Player
3. **Convenient:** Use built-in recordings viewer page

**Recordings location:** Downloads folder  
**File format:** .webm  
**Viewer page:** Click "📁 View Recordings" button

**Ready to view your recordings!** 🎬

---

*Last Updated: April 26, 2026*
