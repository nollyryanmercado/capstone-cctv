# Face Recognition Improvements

## What Changed

### Previous Approach (Cropping Method)
- YOLO detected person → Crop person box → Run face recognition on crop
- **Problem**: Faces in crops were often too small or poorly positioned
- **Problem**: Only ran when motion detected
- **Problem**: Slower (one recognition per person)

### New Approach (Full-Frame Recognition)
- Run face recognition on ENTIRE frame FIRST
- YOLO detects full-body persons
- Match detected faces to person boxes
- Display person's name on their full-body bounding box

## Benefits

✅ **More Accurate** - Faces detected in full context, not cropped regions
✅ **Always Runs** - Face recognition on every frame, not just when motion detected
✅ **Identifies Stationary People** - Works even if person is standing still
✅ **Faster** - Only one face recognition call per frame instead of per person
✅ **Better UX** - Name appears on full-body box, easier to see who is where

## Detection Pipeline

```
1. Decode frame
2. 🔍 RUN FULL-FRAME FACE RECOGNITION → Find all faces + identify them
3. Run motion detection → Find moving regions
4. 🎯 RUN YOLO → Detect full-body persons (PRIMARY)
5. Run face detection fallback → Estimate person boxes from faces if needed
6. Track all detections → Assign consistent IDs
7. 🔗 MATCH FACES TO PERSON BOXES → Link identified faces to tracked persons
8. Return results with person boxes showing names
```

## Key Parameters

### YOLO Person Detection
- **Confidence Threshold**: 30% (lowered from 40%)
- **Minimum Size**: 30x60 pixels (relaxed from 40x80)
- **NMS Threshold**: 0.4 (adjusted for better overlap handling)

### Face Recognition
- Runs on full frame every 500ms
- Matches faces to person boxes by checking if face center is within person box
- Falls back to overlap detection if center check fails

## Console Output

You'll see detailed logging like:

```
============================================================
[FRAME 123] Starting detection pipeline
============================================================
[Frame Info] Size: 640x480, Channels: 3
[Motion Detection] Running background subtraction...
[Motion Detection] Found 2 motion regions
[Motion Detection] After merging: 2 regions
[YOLO] Running detection on frame 123...
[YOLO] Processing 2 output layers...
[YOLO] Found 1 person detections before NMS
[YOLO] After NMS: 1 detections
[YOLO] ✓ Person detected at (120,50,180x420) conf=0.85
[Detection] ✓ Using 1 YOLO person detections
[Face Detection] Running face detection as fallback...
[Face Detection] Found 1 face(s)
[Face Fallback] Skipping - YOLO already detected 1 person(s)
[Full Frame Recognition] Running face recognition on entire frame...
[Full Frame Recognition] Found 1 face(s) in frame
[Tracker] Updating with 1 detection(s)...
[Tracker] Currently tracking 1 object(s)
[Track #1] Human detected, searching for face match...
[Track #1] ✓ Matched with face: John Doe (0.95)

[RESULT] Tracked Objects: 1, Faces: 1
[RESULT] Processing Time: 245ms
============================================================
```

## Testing

1. Start the API server: `python -m uvicorn api.main:app --host 0.0.0.0 --port 8080`
2. Open camera page: `http://192.168.1.9:8000/`
3. Open monitor page: `http://192.168.1.9:8000/monitor.html`
4. Watch the console for detailed detection logs
5. Stand in front of camera - you should see:
   - Full-body bounding box (cyan)
   - Your name on the box (if registered)
   - Activity status (walking, standing, etc.)

## Expected Behavior

### When You're in Frame:
- YOLO detects your full body → Cyan box around you
- Face recognition identifies you → Your name appears on the box
- Tracker maintains consistent ID → Same "Track #X" number
- Activity detection → Shows "walking", "standing", etc.

### When You're Stationary:
- YOLO still detects you (not motion-dependent)
- Face recognition still identifies you
- Box stays visible (max_disappeared = 50 frames)
- Name remains on box

### When Multiple People:
- Each person gets their own box and track ID
- Each person's face is identified separately
- Names appear on respective person boxes
- No duplicate detections (NMS removes overlaps)

## Files Modified

- `api/services/cctv_processor.py` - Main detection logic with full-frame recognition
- Added extensive debug logging throughout pipeline
- Improved YOLO parameters for better detection
- New face-to-person matching algorithm

## Next Steps

If detection still isn't working:
1. Check console logs for errors
2. Verify YOLO model files exist (yolov3-tiny.weights, yolov3-tiny.cfg)
3. Ensure lighting is adequate
4. Try adjusting confidence threshold lower (0.25 or 0.2)
5. Check if faces are being detected in full-frame recognition
