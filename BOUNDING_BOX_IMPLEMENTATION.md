# Face Bounding Box Implementation

## Summary

Added real-time face recognition with bounding boxes that appear over detected faces in recognition mode.

## New Features

### 1. RecognitionService (`services/RecognitionService.ts`)
- Captures frames from the camera every 1 second
- Sends frames to the `/api/v1/recognize` endpoint
- Returns detected faces with locations and identities
- Handles processing state to prevent overlapping requests

### 2. FaceBoundingBoxes Component (`components/FaceBoundingBoxes.tsx`)
- Displays colored bounding boxes over detected faces
- Shows person's name and confidence percentage
- Green boxes for recognized faces, orange for unknown faces
- Positioned as an overlay on top of the camera view

### 3. Updated App.tsx
- Added real-time recognition that starts when entering recognition mode
- Displays face count and recognition status in the bottom bar
- Automatically stops recognition when leaving the mode
- Overlays bounding boxes on the camera view

## How It Works

1. **Enter Recognition Mode**: Tap "Start Recognition" from home screen
2. **Automatic Recognition**: Every 1 second, the app:
   - Captures a frame from the camera
   - Sends it to the API for face detection and recognition
   - Updates the bounding boxes overlay
3. **Visual Feedback**: 
   - Green boxes with names for recognized faces
   - Orange boxes with "Unknown" for unrecognized faces
   - Confidence percentage shown for recognized faces

## Visual Elements

- **Bounding Boxes**: Colored rectangles around detected faces
- **Labels**: Name and confidence above each box
- **Status Info**: Shows recognition status and face count in bottom bar
- **Colors**: 
  - Green (#4CAF50) for recognized faces
  - Orange (#FF9800) for unknown faces

## Performance

- Recognition runs every 1 second (configurable)
- Lower image quality (0.6) for faster processing
- Skip image processing for speed
- Prevents overlapping API calls

## Testing

To test the bounding boxes:

1. Start the API server
2. Register a face using "Register Face"
3. Go to "Start Recognition" 
4. Point the camera at your face
5. You should see a green bounding box with your name appear

The system will show bounding boxes around any detected faces, with your registered name appearing for recognized faces.