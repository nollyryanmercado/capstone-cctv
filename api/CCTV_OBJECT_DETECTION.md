# CCTV Object Detection & Activity Recognition

## Overview

The CCTV system now includes intelligent object classification and activity detection:

- **Object Classification**: Identifies humans, animals, and objects (vehicles, etc.)
- **Activity Detection**: Recognizes what tracked objects are doing
- **Selective Tracking**: Only tracks humans, animals, and vehicles (filters out static objects)

## Features

### Object Categories

1. **👤 Human** (person)
   - Activities: standing, walking, running, moving slowly
   - Face recognition enabled

2. **🐾 Animal** (cat, dog, bird, horse, etc.)
   - Activities: stationary, moving, running
   - No face recognition

3. **📦 Object** (vehicles only: car, motorcycle, bicycle, bus, truck, boat)
   - Activities: parked, moving slowly, driving
   - No face recognition

### Activity Detection

Activities are detected based on movement patterns:

- **Stationary**: No significant movement (< 5 pixels)
- **Moving slowly**: Slow movement (5-20 pixels)
- **Walking**: Moderate movement for humans (5-20 pixels)
- **Running**: Fast movement for humans/animals (> 20 pixels)
- **Driving**: Fast movement for vehicles (> 10 pixels)
- **Appeared**: Object just entered the scene

## Setup

### 1. Download YOLO Model

Run the download script to get the YOLOv3-tiny model files:

```bash
cd api
python download_yolo.py
```

This will download:
- `yolov3-tiny.weights` (~33 MB)
- `yolov3-tiny.cfg`

### 2. Start the System

The CCTV processor will automatically use the YOLO model if the files are present.

If the model files are not found, the system will still work but without object classification (all objects will be labeled as "unknown").

## Display Format

### Web Monitor (monitor.html)

Tracked objects are displayed with cyan bounding boxes and labels like:

```
Track #1 👤 person - walking (John 95%)
Track #2 🐾 cat - moving
Track #3 📦 car - driving
```

### Mobile App (React Native)

Same format with emoji indicators for category and activity descriptions.

## Performance

- **YOLOv3-tiny**: Lightweight model optimized for speed
- **Processing**: ~50-100ms per frame on CPU
- **Accuracy**: Good for common objects (80+ COCO classes)

## Filtering

The system only tracks:
- Humans (always tracked)
- Animals (always tracked)
- Vehicles: car, motorcycle, bicycle, bus, truck, boat

Static objects like chairs, tables, plants, etc. are filtered out to reduce noise.

## Technical Details

### Object Detection

Uses OpenCV DNN module with YOLOv3-tiny:
- 80 COCO object classes
- Confidence threshold: 30%
- Runs on CPU (no GPU required)

### Activity Detection

Based on bounding box movement between frames:
- Tracks previous position for each object
- Calculates displacement (dx, dy)
- Classifies activity based on speed and object type

### Integration

- Seamlessly integrated with existing face recognition
- Face recognition only attempted for humans
- Backward compatible with existing API

## Troubleshooting

### Model not loading

If you see "YOLO model not found" in logs:
1. Run `python download_yolo.py` in the `api` directory
2. Verify `yolov3-tiny.weights` and `yolov3-tiny.cfg` exist
3. Restart the API server

### Slow performance

If processing is too slow:
- The system already uses YOLOv3-tiny (fastest YOLO variant)
- Consider reducing frame rate in `websocket_recognition.py`
- Object classification runs on every frame but can be throttled

### Incorrect classifications

- YOLO confidence threshold is 30% (adjustable in code)
- Some objects may be misclassified (e.g., person as bicycle)
- This is a POC - production systems would use more advanced models

## Future Enhancements

Possible improvements for production:
- GPU acceleration for faster processing
- More sophisticated activity recognition (pose estimation)
- Custom trained models for specific use cases
- Object re-identification across camera views
