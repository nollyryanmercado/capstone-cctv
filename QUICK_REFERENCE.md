# GuardianEye - Quick Reference Card

## 🚀 Start System

```bash
start-all.bat
```

---

## 🌐 URLs

| Service | URL | Purpose |
|---------|-----|---------|
| Camera (Desktop) | `https://192.168.1.9:8000/web/` | Stream camera |
| Monitor | `https://192.168.1.9:8000/web/monitor.html` | View detections |
| Recordings | `http://192.168.1.9:8001/web/recordings-manager.html` | Manage recordings |
| API | `http://192.168.1.9:8080` | Backend API |

---

## 📹 Recording Controls

### Auto-Recording

**Enable:**
- ☑ Record when registered person detected
- ☑ Record when any person detected

**Behavior:**
- Starts automatically on detection
- Stops after **10 seconds** of no detections
- Uploads to server automatically

### Manual Recording

**Start:** Click "📹 Start Manual Recording"  
**Stop:** Click "⏹️ Stop Recording"

---

## 🎯 Auto-Stop Feature

```
Person detected → Recording starts
Person present  → Recording continues
Person leaves   → 10 second countdown
10 seconds pass → Recording stops
                  Upload to server
```

**Key Points:**
- ✅ Countdown resets if person returns
- ✅ Saves storage space
- ✅ Only records relevant footage
- ✅ Automatic upload

---

## 📁 View Recordings

**From Monitor:**
1. Click "📁 Manage Recordings"

**Actions:**
- ▶️ Play in browser
- 💾 Download to computer
- 🗑️ Delete from server

---

## 🔧 Settings

### API Endpoint
Default: `http://192.168.1.9:8080`

### Auth Token
Default: `your-secret-token`

### Auto-Stop Delay
Default: 10 seconds (10,000ms)

---

## 📊 Detection Feed

**Icons:**
- 👤 Person detected
- ✅ Identified as [Name]
- → Activity change
- 🐾 Animal detected
- ❓ Unknown person

---

## 🎨 Bounding Boxes

**Colors:**
- 🟢 Green = Known person
- 🔴 Red = Unknown person
- 🔵 Cyan = Tracked object

---

## ⚡ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| F11 | Fullscreen video |
| M | Toggle mute |

---

## 🐛 Quick Troubleshooting

### Recording Won't Stop
- Wait full 10 seconds
- Check person left frame completely
- Refresh page

### Upload Fails
- Check API server running (port 8080)
- Verify network connection
- Check disk space

### No Detections
- Check camera streaming
- Verify lighting
- Ensure person visible

### Manager Empty
- Check API endpoint correct
- Verify server running
- Refresh page

---

## 📈 Stats Panel

| Stat | Meaning |
|------|---------|
| FPS | Detection frame rate |
| Latency | Processing time |
| Faces | Number of faces |
| Frames | Total processed |
| Audio | Audio status |

---

## 🎯 Common Tasks

### Start Monitoring
1. `start-all.bat`
2. Open camera page
3. Open monitor page
4. Click "Connect"

### Enable Auto-Recording
1. In monitor page
2. Check "Record when registered person detected"
3. Done!

### View Recordings
1. Click "📁 Manage Recordings"
2. Click on recording card
3. Video plays in modal

### Delete Old Recordings
1. Open recordings manager
2. Click "🗑️ Delete All"
3. Confirm

---

## 📝 File Locations

| Item | Location |
|------|----------|
| Recordings | `recordings/` folder |
| Metadata | `recordings/metadata.json` |
| Known Faces | `api/known_faces/` |
| Logs | Browser console |

---

## 🔒 Security

- ✅ HTTPS enabled
- ✅ Bearer token auth
- ✅ Local network only
- ✅ No cloud upload

---

## 📞 Support

**Documentation:**
- `COMPLETE_SYSTEM_GUIDE.md` - Full guide
- `TESTING_AUTO_FEATURES.md` - Testing guide
- `AUTO_RECORDING_SUMMARY.md` - Quick summary

**Debug:**
- Check browser console (F12)
- Check server console
- Review system log in monitor

---

## ✅ Quick Checklist

**Before Starting:**
- [ ] All services running
- [ ] Camera permissions granted
- [ ] Network connected

**For Recording:**
- [ ] Auto-recording enabled
- [ ] Detection working
- [ ] Person in frame

**After Recording:**
- [ ] Recording stopped
- [ ] Upload successful
- [ ] Visible in manager

---

## 🎉 That's It!

**Simple workflow:**
1. Start services
2. Open pages
3. Enable auto-recording
4. Let it run!

**System handles:**
- ✅ Detection
- ✅ Recording
- ✅ Auto-stop
- ✅ Upload
- ✅ Storage

**You just:**
- 👀 Monitor
- 📹 Review recordings
- 🗑️ Delete old files

---

*Keep this card handy for quick reference!*
