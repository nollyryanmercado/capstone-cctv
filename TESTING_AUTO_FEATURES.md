# Testing Auto Recording Features

## ✅ Features to Test

### 1. Auto-Stop Recording
### 2. Automatic Server Upload
### 3. Recordings Manager

---

## 🧪 Test 1: Auto-Stop Recording

### Setup
1. Start all services: `start-all.bat`
2. Open monitor: `https://192.168.1.9:8000/web/monitor.html`
3. Enable auto-recording:
   - ☑ Record when registered person detected
   - OR ☑ Record when any person detected

### Test Steps

**Step 1: Trigger Recording**
1. Stand in front of camera
2. Wait for detection
3. Verify: Indicator shows "⏺️ Recording" (red)
4. Verify: Detection log shows "● Detected"

**Step 2: Stay in Frame**
1. Remain in camera view
2. Move around slightly
3. Verify: Recording continues
4. Verify: Duration counter increases

**Step 3: Leave Frame**
1. Step out of camera view
2. Verify: Recording continues (10s grace period)
3. Wait 10 seconds
4. Verify: Indicator changes to "⏺️ Not Recording" (gray)
5. Verify: System log shows "No detections for 10 seconds, stopping recording"
6. Verify: System log shows "Uploading recording to server..."
7. Verify: System log shows "Recording saved on server: cctv-recording-..."

**Step 4: Return Before 10 Seconds**
1. Stand in front of camera
2. Wait for detection
3. Recording starts
4. Leave frame
5. Return within 10 seconds
6. Verify: Recording continues (countdown reset)
7. Leave again
8. Wait 10 seconds
9. Verify: Recording stops

### Expected Results
- ✅ Recording starts on detection
- ✅ Recording continues while person present
- ✅ Recording continues for 10s after person leaves
- ✅ Recording stops after 10s of no detections
- ✅ Countdown resets if person returns
- ✅ Upload happens automatically

### Troubleshooting

**Recording doesn't stop:**
- Check browser console for errors
- Verify detection is working (check detection log)
- Ensure person actually left frame completely
- Wait full 10 seconds

**Recording stops too early:**
- Check if detection is working properly
- Verify person is clearly visible
- Check lighting conditions
- Adjust detection sensitivity if needed

---

## 🧪 Test 2: Automatic Server Upload

### Setup
1. Complete Test 1 (auto-stop recording)
2. Verify API server is running on port 8080

### Test Steps

**Step 1: Verify Upload**
1. After recording stops, check system log
2. Verify: "Uploading recording to server..."
3. Verify: "Recording saved on server: cctv-recording-..."
4. Note the filename

**Step 2: Check Server Storage**
1. Navigate to project folder
2. Open `recordings/` folder
3. Verify: Recording file exists
4. Verify: `metadata.json` exists
5. Open `metadata.json`
6. Verify: Recording entry with correct filename

**Step 3: Test Fallback**
1. Stop API server
2. Trigger recording
3. Stop recording manually
4. Verify: "Upload failed" in log
5. Verify: File downloads to browser Downloads folder

### Expected Results
- ✅ Upload starts automatically after recording stops
- ✅ Progress shown in log
- ✅ Success message displayed
- ✅ File saved in recordings/ folder
- ✅ Metadata updated
- ✅ Fallback to local download if upload fails

### Troubleshooting

**Upload fails:**
- Check API server is running: `http://192.168.1.9:8080`
- Check network connection
- Check server disk space
- Review server console for errors

**File not in recordings/ folder:**
- Check server is running
- Verify recordings/ folder exists
- Check file permissions
- Review server logs

---

## 🧪 Test 3: Recordings Manager

### Setup
1. Complete Test 1 and Test 2
2. Have at least one recording saved

### Test Steps

**Step 1: Access Manager**
1. In monitor page, click "📁 Manage Recordings"
2. New tab opens: recordings-manager.html
3. Verify: Page loads
4. Verify: Stats show correct counts
5. Verify: Recording cards displayed

**Step 2: Verify API Endpoint**
1. Check API endpoint input field
2. Default should be: `http://192.168.1.9:8080`
3. If different, update it
4. Click "🔄 Refresh"
5. Verify: Recordings load

**Step 3: View Recording**
1. Click on a recording card
2. Verify: Modal opens
3. Verify: Video plays
4. Verify: Playback controls work
5. Close modal
6. Verify: Recording marked as "Viewed"

**Step 4: Download Recording**
1. Click "💾 Download" button on a recording
2. Verify: File downloads to browser
3. Verify: File can be played in VLC or browser

**Step 5: Delete Recording**
1. Click "🗑️ Delete" button on a recording
2. Confirm deletion
3. Verify: Recording removed from list
4. Verify: Stats updated
5. Check recordings/ folder
6. Verify: File deleted from server

**Step 6: Delete All**
1. Click "🗑️ Delete All" button
2. Confirm deletion
3. Verify: All recordings removed
4. Verify: Empty state shown
5. Check recordings/ folder
6. Verify: All files deleted

### Expected Results
- ✅ Manager loads successfully
- ✅ Recordings displayed in grid
- ✅ Stats accurate
- ✅ Play works in modal
- ✅ Download works
- ✅ Delete works
- ✅ Delete All works
- ✅ Viewed status tracked

### Troubleshooting

**Manager shows "Failed to load recordings":**
- Check API endpoint is correct
- Verify API server is running
- Check browser console for CORS errors
- Try refreshing page

**Video won't play:**
- Try different browser (Chrome recommended)
- Download and play in VLC
- Check file isn't corrupted
- Verify WebM codec support

**Delete doesn't work:**
- Check API server is running
- Verify file permissions
- Check server logs for errors
- Try refreshing page

---

## 🧪 Test 4: End-to-End Workflow

### Complete Workflow Test

**Scenario:** Registered person enters and leaves

1. **Setup**
   - Start all services
   - Open monitor
   - Enable "Record when registered person detected"

2. **Person Enters**
   - Registered person (e.g., John Doe) enters frame
   - Verify: Recording starts
   - Verify: Detection log shows "✓ Identified as John Doe"
   - Verify: Indicator red

3. **Person Stays**
   - Person remains in frame for 30 seconds
   - Verify: Recording continues
   - Verify: Duration shows ~30 seconds

4. **Person Leaves**
   - Person exits frame
   - Verify: Recording continues
   - Wait 10 seconds
   - Verify: Recording stops
   - Verify: Upload starts
   - Verify: Success message

5. **View Recording**
   - Click "📁 Manage Recordings"
   - Verify: New recording appears
   - Verify: Shows "John Doe" in persons
   - Verify: Duration ~40 seconds (30s + 10s grace)
   - Click recording
   - Verify: Video plays
   - Verify: Shows John Doe in video

6. **Cleanup**
   - Delete recording
   - Verify: Removed from list

### Expected Results
- ✅ Complete workflow works end-to-end
- ✅ All features work together
- ✅ No errors in console
- ✅ Recording quality good
- ✅ Metadata accurate

---

## 📊 Test Results Template

### Test Date: ___________
### Tester: ___________

| Test | Status | Notes |
|------|--------|-------|
| Auto-Stop Recording | ☐ Pass ☐ Fail | |
| Automatic Upload | ☐ Pass ☐ Fail | |
| Recordings Manager | ☐ Pass ☐ Fail | |
| End-to-End Workflow | ☐ Pass ☐ Fail | |

### Issues Found:
1. 
2. 
3. 

### Overall Result: ☐ Pass ☐ Fail

---

## 🔧 Configuration for Testing

### Adjust Auto-Stop Delay

For faster testing, reduce the delay:

```javascript
// In web/monitor.html, line ~431
const NO_DETECTION_STOP_DELAY = 10000; // 10 seconds

// Change to 5 seconds for testing:
const NO_DETECTION_STOP_DELAY = 5000;
```

### Enable Debug Logging

Add more logging for testing:

```javascript
// In checkAutoRecording function
console.log('Last detection:', lastDetectionTime);
console.log('Time since last:', Date.now() - lastDetectionTime);
console.log('Should stop:', timeSinceLastDetection > NO_DETECTION_STOP_DELAY);
```

---

## ✅ Checklist

Before marking tests complete:

- [ ] Auto-stop works consistently
- [ ] 10-second delay is accurate
- [ ] Countdown resets on re-detection
- [ ] Upload succeeds
- [ ] Fallback download works
- [ ] Recordings manager loads
- [ ] API endpoint configurable
- [ ] Play works
- [ ] Download works
- [ ] Delete works
- [ ] Metadata accurate
- [ ] No console errors
- [ ] Performance acceptable

---

## 🎉 Success Criteria

All tests pass when:

1. ✅ Recording starts automatically on detection
2. ✅ Recording stops after 10s of no detections
3. ✅ Upload happens automatically
4. ✅ Recordings appear in manager
5. ✅ All manager functions work
6. ✅ No errors in console
7. ✅ System is stable

---

*Last Updated: April 26, 2026*
