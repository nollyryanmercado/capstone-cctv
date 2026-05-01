"""
CCTV Processor service for motion detection, object tracking, and face recognition.
"""

import cv2
import logging
import numpy as np
import base64
import time
from scipy.spatial import distance as dist
from collections import OrderedDict

logger = logging.getLogger(__name__)

# COCO class names for object detection
COCO_CLASSES = [
    "person", "bicycle", "car", "motorcycle", "airplane", "bus", "train", "truck", "boat",
    "traffic light", "fire hydrant", "stop sign", "parking meter", "bench", "bird", "cat",
    "dog", "horse", "sheep", "cow", "elephant", "bear", "zebra", "giraffe", "backpack",
    "umbrella", "handbag", "tie", "suitcase", "frisbee", "skis", "snowboard", "sports ball",
    "kite", "baseball bat", "baseball glove", "skateboard", "surfboard", "tennis racket",
    "bottle", "wine glass", "cup", "fork", "knife", "spoon", "bowl", "banana", "apple",
    "sandwich", "orange", "broccoli", "carrot", "hot dog", "pizza", "donut", "cake", "chair",
    "couch", "potted plant", "bed", "dining table", "toilet", "tv", "laptop", "mouse",
    "remote", "keyboard", "cell phone", "microwave", "oven", "toaster", "sink", "refrigerator",
    "book", "clock", "vase", "scissors", "teddy bear", "hair drier", "toothbrush"
]

# Animal classes from COCO
ANIMAL_CLASSES = {"bird", "cat", "dog", "horse", "sheep", "cow", "elephant", "bear", "zebra", "giraffe"}

# Activity detection based on movement patterns
def detect_activity(prev_bbox, curr_bbox, object_type):
    """
    Detect activity based on bounding box movement.
    
    Args:
        prev_bbox: Previous bounding box (x, y, w, h) or None
        curr_bbox: Current bounding box (x, y, w, h)
        object_type: Type of object (person, cat, car, etc.)
        
    Returns:
        str: Activity description
    """
    if prev_bbox is None:
        return "appeared"
    
    prev_x, prev_y, prev_w, prev_h = prev_bbox
    curr_x, curr_y, curr_w, curr_h = curr_bbox
    
    # Calculate movement
    dx = curr_x - prev_x
    dy = curr_y - prev_y
    
    # Calculate size change
    size_change = (curr_w * curr_h) - (prev_w * prev_h)
    
    # Determine activity based on movement and object type
    if abs(dx) < 5 and abs(dy) < 5:
        if object_type == "person":
            return "standing"
        elif object_type in ANIMAL_CLASSES:
            return "stationary"
        else:
            return "parked"
    
    # Moving
    speed = np.sqrt(dx**2 + dy**2)
    
    if object_type == "person":
        if speed > 20:
            return "running"
        elif speed > 5:
            return "walking"
        else:
            return "moving slowly"
    elif object_type in ANIMAL_CLASSES:
        if speed > 15:
            return "running"
        else:
            return "moving"
    elif object_type in ["car", "motorcycle", "bicycle", "bus", "truck"]:
        if speed > 10:
            return "driving"
        else:
            return "moving slowly"
    else:
        return "moving"


class CentroidTracker:
    """
    Simple centroid-based tracker that assigns integer IDs to detected bounding boxes.
    Matches to nearest existing centroid and retires tracks after max_disappeared frames.
    """
    
    def __init__(self, max_disappeared: int = 30, max_objects: int = 20):
        """
        Initialize the centroid tracker.
        
        Args:
            max_disappeared: Maximum number of frames a track can be absent before retirement
            max_objects: Maximum number of simultaneous objects to track
        """
        self.next_object_id = 0
        self.objects = OrderedDict()  # {object_id: centroid}
        self.disappeared = OrderedDict()  # {object_id: frame_count}
        self.max_disappeared = max_disappeared
        self.max_objects = max_objects
    
    def register(self, centroid):
        """Register a new object with the next available ID."""
        self.objects[self.next_object_id] = centroid
        self.disappeared[self.next_object_id] = 0
        self.next_object_id += 1
    
    def deregister(self, object_id):
        """Remove an object from tracking."""
        del self.objects[object_id]
        del self.disappeared[object_id]
    
    def update(self, rects):
        """
        Update the tracker with new detections.
        
        Args:
            rects: List of tuples (x, y, w, h) representing bounding boxes
            
        Returns:
            dict: Mapping of {track_id: (x, y, w, h)}
        """
        # If no detections, mark all existing objects as disappeared
        if len(rects) == 0:
            for object_id in list(self.disappeared.keys()):
                self.disappeared[object_id] += 1
                
                # Remove objects that have been gone too long
                if self.disappeared[object_id] > self.max_disappeared:
                    self.deregister(object_id)
            
            return {}
        
        # Initialize array of input centroids for current frame
        input_centroids = np.zeros((len(rects), 2), dtype="int")
        
        # Calculate centroids from bounding boxes
        for (i, (x, y, w, h)) in enumerate(rects):
            cx = int(x + w / 2.0)
            cy = int(y + h / 2.0)
            input_centroids[i] = (cx, cy)
        
        # If no existing objects, register all detections as new objects
        if len(self.objects) == 0:
            for i in range(len(input_centroids)):
                if len(self.objects) < self.max_objects:
                    self.register(input_centroids[i])
        else:
            # Get existing object centroids
            object_centroids = list(self.objects.values())
            object_ids = list(self.objects.keys())
            
            # Compute distance matrix between existing and input centroids
            D = dist.cdist(np.array(object_centroids), input_centroids)
            
            # Find minimum values and sort by distance
            rows = D.min(axis=1).argsort()
            cols = D.argmin(axis=1)[rows]
            
            # Keep track of used row and column indices
            used_row_idxs = set()
            used_col_idxs = set()
            
            # Loop over the (row, column) index tuples
            for (row, col) in zip(rows, cols):
                # Ignore if already examined
                if row in used_row_idxs or col in used_col_idxs:
                    continue
                
                # Update the centroid and reset disappeared counter
                object_id = object_ids[row]
                self.objects[object_id] = input_centroids[col]
                self.disappeared[object_id] = 0
                
                # Mark as used
                used_row_idxs.add(row)
                used_col_idxs.add(col)
            
            # Handle unmatched detections and objects
            unused_rows = set(range(0, D.shape[0])).difference(used_row_idxs)
            unused_cols = set(range(0, D.shape[1])).difference(used_col_idxs)
            
            # If more objects than detections, mark objects as disappeared
            if D.shape[0] >= D.shape[1]:
                for row in unused_rows:
                    object_id = object_ids[row]
                    self.disappeared[object_id] += 1
                    
                    # Remove if disappeared too long
                    if self.disappeared[object_id] > self.max_disappeared:
                        self.deregister(object_id)
            
            # If more detections than objects, register new objects
            else:
                for col in unused_cols:
                    if len(self.objects) < self.max_objects:
                        self.register(input_centroids[col])
        
        # Build result dictionary mapping track_id to bounding box
        # Include objects that were matched recently (within last few frames)
        result = {}
        used_rects = set()
        
        for object_id in self.objects.keys():
            # Include objects that are currently visible OR recently disappeared (within 5 frames)
            if self.disappeared[object_id] <= 5:  # Changed from 0 to 5
                centroid = self.objects[object_id]
                
                # Find closest unused input rect to this centroid
                min_dist = float('inf')
                closest_rect = None
                closest_idx = None
                
                for i, rect in enumerate(rects):
                    if i in used_rects:
                        continue
                        
                    x, y, w, h = rect
                    rect_centroid = (int(x + w / 2.0), int(y + h / 2.0))
                    d = dist.euclidean(centroid, rect_centroid)
                    
                    if d < min_dist:
                        min_dist = d
                        closest_rect = rect
                        closest_idx = i
                
                if closest_rect is not None:
                    result[object_id] = closest_rect
                    used_rects.add(closest_idx)
                elif self.disappeared[object_id] > 0:
                    # If no new detection but recently seen, use last known position
                    # Estimate position from centroid
                    cx, cy = centroid
                    # Use a default size (will be updated when detection returns)
                    w, h = 200, 400  # Approximate person size
                    x = max(0, cx - w // 2)
                    y = max(0, cy - h // 2)
                    result[object_id] = (x, y, w, h)
        
        return result


class CCTVProcessor:
    """
    Main CCTV processor that handles motion detection, tracking, and face recognition.
    """
    
    def __init__(self):
        """Initialize the CCTV processor."""
        # Use longer disappearance time to keep tracks even when stationary
        self.tracker = CentroidTracker(max_disappeared=50, max_objects=8)  # Balanced at 8
        # Initialize MOG2 background subtractor with less sensitive parameters
        self.bg_subtractor = cv2.createBackgroundSubtractorMOG2(
            detectShadows=True,
            history=100,  # Longer history for more stable background
            varThreshold=25  # Higher threshold to reduce false positives
        )
        self.frame_count = 0
        
        # Load YOLO model for object detection
        import os
        yolo_weights = "api/yolov3-tiny.weights"
        yolo_cfg = "api/yolov3-tiny.cfg"
        
        print("=" * 60)
        print("INITIALIZING YOLO OBJECT DETECTION")
        print("=" * 60)
        print(f"Weights path: {os.path.abspath(yolo_weights)}")
        print(f"Config path: {os.path.abspath(yolo_cfg)}")
        print(f"Weights exists: {os.path.exists(yolo_weights)}")
        print(f"Config exists: {os.path.exists(yolo_cfg)}")
        
        logger.info(f"Attempting to load YOLO from: {os.path.abspath(yolo_weights)}")
        logger.info(f"Weights file exists: {os.path.exists(yolo_weights)}")
        logger.info(f"Config file exists: {os.path.exists(yolo_cfg)}")
        
        try:
            # Try to load YOLOv3-tiny
            print("Loading YOLO model...")
            self.net = cv2.dnn.readNet(yolo_weights, yolo_cfg)
            print("[OK] YOLO MODEL LOADED SUCCESSFULLY!")
            logger.info("[OK] Loaded YOLOv3-tiny model successfully!")
        except Exception as e:
            print(f"[FAIL] FAILED TO LOAD YOLO: {e}")
            logger.error(f"[FAIL] Failed to load YOLO model: {e}")
            self.net = None
        
        print("=" * 60)
        
        if self.net is not None:
            self.net.setPreferableBackend(cv2.dnn.DNN_BACKEND_OPENCV)
            self.net.setPreferableTarget(cv2.dnn.DNN_TARGET_CPU)
            self.layer_names = self.net.getLayerNames()
            self.output_layers = [self.layer_names[i - 1] for i in self.net.getUnconnectedOutLayers()]
        
        # Track previous bounding boxes for activity detection
        self.prev_bboxes = {}  # {track_id: (x, y, w, h)}
    
    def detect_motion(self, frame):
        """
        Detect motion in frame using MOG2 background subtraction.
        
        Args:
            frame: OpenCV image (BGR format)
            
        Returns:
            list: List of bounding box tuples (x, y, w, h) for detected motion regions
        """
        # Apply background subtraction
        fg_mask = self.bg_subtractor.apply(frame)
        
        # Remove shadows (value 127 in MOG2)
        _, fg_mask = cv2.threshold(fg_mask, 200, 255, cv2.THRESH_BINARY)
        
        # Apply morphological operations to merge nearby regions and remove noise
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
        fg_mask = cv2.morphologyEx(fg_mask, cv2.MORPH_OPEN, kernel)  # Remove noise
        fg_mask = cv2.morphologyEx(fg_mask, cv2.MORPH_CLOSE, kernel)  # Fill holes
        fg_mask = cv2.dilate(fg_mask, kernel, iterations=1)
        
        # Find contours in the foreground mask
        contours, _ = cv2.findContours(fg_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        # Filter contours and extract bounding boxes
        motion_rects = []
        for contour in contours:
            # Calculate contour area
            area = cv2.contourArea(contour)
            
            # Filter out small contours (balanced threshold)
            if area >= 2500:  # Balanced between 2000 and 3000
                x, y, w, h = cv2.boundingRect(contour)
                
                # Filter out very thin or very wide boxes (likely noise)
                aspect_ratio = w / h if h > 0 else 0
                if aspect_ratio < 0.2 or aspect_ratio > 4.5:  # Slightly relaxed
                    continue
                
                # Filter out very small boxes (relaxed)
                if w < 60 or h < 100:  # Relaxed from 80x120
                    continue
                
                # Expand bounding box slightly
                padding = 10
                x = max(0, x - padding)
                y = max(0, y - padding)
                w = min(frame.shape[1] - x, w + 2 * padding)
                h = min(frame.shape[0] - y, h + 2 * padding)
                
                motion_rects.append((x, y, w, h))
        
        return motion_rects
    
    def classify_object(self, frame, bbox):
        """
        Classify object in bounding box using YOLO.
        
        Args:
            frame: OpenCV image
            bbox: Tuple (x, y, w, h)
            
        Returns:
            tuple: (object_type, category, confidence) where category is "human", "animal", or "object"
        """
        if self.net is None:
            return ("unknown", "object", 0.0)
        
        try:
            x, y, w, h = bbox
            
            # Crop region
            crop = frame[y:y+h, x:x+w]
            
            if crop.shape[0] < 20 or crop.shape[1] < 20:
                return ("unknown", "object", 0.0)
            
            # Prepare blob for YOLO
            blob = cv2.dnn.blobFromImage(crop, 1/255.0, (416, 416), swapRB=True, crop=False)
            self.net.setInput(blob)
            outputs = self.net.forward(self.output_layers)
            
            # Process detections
            best_confidence = 0
            best_class_id = -1
            
            for output in outputs:
                for detection in output:
                    scores = detection[5:]
                    class_id = np.argmax(scores)
                    confidence = scores[class_id]
                    
                    if confidence > best_confidence:
                        best_confidence = confidence
                        best_class_id = class_id
            
            if best_class_id >= 0 and best_confidence > 0.3:
                object_type = COCO_CLASSES[best_class_id]
                
                # Categorize
                if object_type == "person":
                    category = "human"
                elif object_type in ANIMAL_CLASSES:
                    category = "animal"
                else:
                    category = "object"
                
                return (object_type, category, float(best_confidence))
            
        except Exception as e:
            logger.warning(f"Object classification failed: {e}")
        
        return ("unknown", "object", 0.0)
    
    def _rects_overlap(self, rect1, rect2, threshold=0.3):
        """
        Check if two rectangles overlap by at least the given threshold.
        
        Args:
            rect1, rect2: Tuples (x, y, w, h)
            threshold: Minimum overlap ratio (0.0 to 1.0)
            
        Returns:
            bool: True if rectangles overlap by at least threshold
        """
        x1, y1, w1, h1 = rect1
        x2, y2, w2, h2 = rect2
        
        # Calculate intersection
        left = max(x1, x2)
        top = max(y1, y2)
        right = min(x1 + w1, x2 + w2)
        bottom = min(y1 + h1, y2 + h2)
        
        if left >= right or top >= bottom:
            return False  # No intersection
        
        # Calculate overlap area
        overlap_area = (right - left) * (bottom - top)
        
        # Calculate areas of both rectangles
        area1 = w1 * h1
        area2 = w2 * h2
        
        # Calculate overlap ratio (intersection over smaller rectangle)
        min_area = min(area1, area2)
        overlap_ratio = overlap_area / min_area if min_area > 0 else 0
        
        return overlap_ratio >= threshold
    
    def _merge_overlapping_rects(self, rects, threshold=0.5):
        """
        Merge overlapping rectangles to reduce duplicate detections.
        
        Args:
            rects: List of tuples (x, y, w, h)
            threshold: Overlap threshold for merging
            
        Returns:
            list: Merged rectangles
        """
        if len(rects) == 0:
            return []
        
        # Sort by area (largest first)
        rects = sorted(rects, key=lambda r: r[2] * r[3], reverse=True)
        
        merged = []
        used = set()
        
        for i, rect1 in enumerate(rects):
            if i in used:
                continue
            
            # Find all rects that overlap with this one
            overlapping = [rect1]
            for j, rect2 in enumerate(rects):
                if i != j and j not in used:
                    if self._rects_overlap(rect1, rect2, threshold):
                        overlapping.append(rect2)
                        used.add(j)
            
            # Merge overlapping rects by taking the bounding box
            if len(overlapping) > 1:
                x_min = min(r[0] for r in overlapping)
                y_min = min(r[1] for r in overlapping)
                x_max = max(r[0] + r[2] for r in overlapping)
                y_max = max(r[1] + r[3] for r in overlapping)
                merged.append((x_min, y_min, x_max - x_min, y_max - y_min))
            else:
                merged.append(rect1)
        
        return merged
    
    def process(self, frame_bytes: bytes) -> dict:
        """
        Process a frame for motion detection, tracking, and face recognition.
        
        Args:
            frame_bytes: Raw JPEG frame data
            
        Returns:
            dict: Processing result with tracked_objects, faces, etc.
        """
        start_time = time.time()
        self.frame_count += 1
        
        print(f"\n{'='*60}")
        print(f"[FRAME {self.frame_count}] Starting detection pipeline")
        print(f"{'='*60}")
        
        try:
            # Decode frame from bytes
            nparr = np.frombuffer(frame_bytes, np.uint8)
            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if frame is None:
                print(f"[ERROR] Failed to decode frame!")
                # Return empty result if frame decode fails
                return {
                    "tracked_objects": [],
                    "faces": [],
                    "frame_b64": "",
                    "processing_time_ms": int((time.time() - start_time) * 1000),
                    "frame_count": self.frame_count
                }
            
            print(f"[Frame Info] Size: {frame.shape[1]}x{frame.shape[0]}, Channels: {frame.shape[2]}")
            
            # Detect motion regions
            print(f"[Motion Detection] Running background subtraction...")
            motion_rects = self.detect_motion(frame)
            print(f"[Motion Detection] Found {len(motion_rects)} motion regions")
            
            # Merge overlapping motion detections
            motion_rects = self._merge_overlapping_rects(motion_rects, threshold=0.5)
            print(f"[Motion Detection] After merging: {len(motion_rects)} regions")
            
            # Store YOLO detections to avoid re-classifying
            yolo_detections = {}  # {(x,y,w,h): (object_type, category, confidence)}
            
            # Use YOLO to detect people (full body detection for CCTV)
            # YOLO is PRIMARY detection method for full-body person detection
            if self.net is not None:
                try:
                    print(f"[YOLO] Running detection on frame {self.frame_count}...")
                    
                    # Prepare frame for YOLO
                    blob = cv2.dnn.blobFromImage(frame, 1/255.0, (416, 416), swapRB=True, crop=False)
                    self.net.setInput(blob)
                    outputs = self.net.forward(self.output_layers)
                    
                    h, w = frame.shape[:2]
                    boxes = []
                    confidences = []
                    class_ids = []
                    
                    print(f"[YOLO] Processing {len(outputs)} output layers...")
                    
                    # Process YOLO detections
                    detection_count = 0
                    for output in outputs:
                        for detection in output:
                            scores = detection[5:]
                            class_id = np.argmax(scores)
                            confidence = scores[class_id]
                            
                            # Only detect persons (class_id = 0) with lower threshold
                            if class_id == 0 and confidence > 0.3:  # Lowered from 0.4 to 0.3
                                detection_count += 1
                                # Get bounding box
                                center_x = int(detection[0] * w)
                                center_y = int(detection[1] * h)
                                width = int(detection[2] * w)
                                height = int(detection[3] * h)
                                
                                # Calculate top-left corner
                                x = int(center_x - width / 2)
                                y = int(center_y - height / 2)
                                
                                boxes.append([x, y, width, height])
                                confidences.append(float(confidence))
                                class_ids.append(class_id)
                    
                    print(f"[YOLO] Found {detection_count} person detections before NMS")
                    
                    # Apply Non-Maximum Suppression to remove overlapping boxes
                    if len(boxes) > 0:
                        indices = cv2.dnn.NMSBoxes(boxes, confidences, 0.3, 0.4)  # Adjusted NMS threshold
                        
                        print(f"[YOLO] After NMS: {len(indices) if len(indices) > 0 else 0} detections")
                        
                        if len(indices) > 0:
                            for i in indices.flatten():
                                x, y, w, h = boxes[i]
                                
                                # Ensure box is within frame
                                x = max(0, x)
                                y = max(0, y)
                                w = min(w, frame.shape[1] - x)
                                h = min(h, frame.shape[0] - y)
                                
                                # More lenient size filter - accept smaller detections
                                if w > 30 and h > 60:  # Reduced from 40x80
                                    rect_tuple = (x, y, w, h)
                                    yolo_detections[rect_tuple] = ("person", "human", confidences[i])
                                    print(f"[YOLO] [OK] Person detected at ({x},{y},{w}x{h}) conf={confidences[i]:.2f}")
                                else:
                                    print(f"[YOLO] [SKIP] Filtered out small detection: {w}x{h}")
                    
                    # Use YOLO detections as primary, motion as fallback
                    if len(yolo_detections) > 0:
                        motion_rects = list(yolo_detections.keys())
                        print(f"[Detection] [OK] Using {len(motion_rects)} YOLO person detections")
                    else:
                        print(f"[Detection] [WARN] No YOLO persons found, using {len(motion_rects)} motion detections as fallback")
                        
                except Exception as e:
                    print(f"[YOLO Detection] [FAIL] Failed: {e}")
                    import traceback
                    traceback.print_exc()
            
            # Also run face detection as additional fallback (not for body detection)
            try:
                print(f"[Face Detection] Running face detection as fallback...")
                
                # Load Haar Cascade face detector
                face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
                
                # Improve image quality for better detection
                gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                gray = cv2.equalizeHist(gray)
                gray = cv2.GaussianBlur(gray, (3, 3), 0)
                
                # Detect faces for recognition purposes only
                faces = face_cascade.detectMultiScale(
                    gray, 
                    scaleFactor=1.08,
                    minNeighbors=3,
                    minSize=(25, 25),
                    flags=cv2.CASCADE_SCALE_IMAGE
                )
                
                print(f"[Face Detection] Found {len(faces)} face(s)")
                
                # If YOLO didn't detect anyone but we see faces, add person boxes
                if len(yolo_detections) == 0 and len(faces) > 0:
                    print(f"[Face Fallback] YOLO found nothing, using face detection to estimate person boxes")
                    for (fx, fy, fw, fh) in faces:
                        # Expand face box to estimate full person
                        person_h = int(fh * 6.5)
                        person_w = int(fw * 2.3)
                        
                        person_x = max(0, int(fx - fw * 0.65))
                        person_y = max(0, fy - int(fh * 0.2))
                        
                        h_frame, w_frame = frame.shape[:2]
                        person_w = min(person_w, w_frame - person_x)
                        person_h = min(person_h, h_frame - person_y)
                        
                        if person_w > 50 and person_h > 100:
                            rect_tuple = (person_x, person_y, person_w, person_h)
                            motion_rects.append(rect_tuple)
                            yolo_detections[rect_tuple] = ("person", "human", 0.85)
                            print(f"[Face Fallback] [OK] Added person box at ({person_x},{person_y},{person_w}x{person_h})")
                elif len(yolo_detections) > 0:
                    print(f"[Face Fallback] Skipping - YOLO already detected {len(yolo_detections)} person(s)")
                        
            except Exception as e:
                print(f"[Face Detection] [FAIL] Failed: {e}")
                import traceback
                traceback.print_exc()
            
            # Run full-frame face recognition to find all faces
            # This ensures we identify faces even if they're within YOLO person boxes
            all_frame_faces = []
            try:
                print(f"[Full Frame Recognition] Running face recognition on entire frame...")
                from api.services.mediapipe_face_recognition import recognize
                face_results = recognize(frame_bytes)
                all_frame_faces = face_results
                print(f"[Full Frame Recognition] Found {len(face_results)} face(s) in frame")
                
                # Add face bounding boxes to motion rects to ensure faces are tracked
                for face in face_results:
                    face_bbox = face["bounding_box"]
                    face_rect = (face_bbox["x"], face_bbox["y"], face_bbox["width"], face_bbox["height"])
                    
                    # Check if this face overlaps significantly with any motion rect
                    overlaps = False
                    for motion_rect in motion_rects:
                        if self._rects_overlap(face_rect, motion_rect, threshold=0.3):
                            overlaps = True
                            break
                    
                    # If face doesn't overlap with motion, add it as a separate tracked region
                    if not overlaps:
                        motion_rects.append(face_rect)
                        print(f"[Full Frame Recognition] Added standalone face box at ({face_rect[0]},{face_rect[1]})")
                            
            except Exception as e:
                print(f"[Full Frame Recognition] [FAIL] Failed: {e}")
                import traceback
                traceback.print_exc()
            
            # Update tracker with detected motion regions (including faces)
            print(f"[Tracker] Updating with {len(motion_rects)} detection(s)...")
            tracked_objects_dict = self.tracker.update(motion_rects)
            print(f"[Tracker] Currently tracking {len(tracked_objects_dict)} object(s)")
            
            # Process each tracked object for face recognition
            tracked_objects = []
            all_faces = []  # Collect all faces for backward compatibility
            
            for track_id, (x, y, w, h) in tracked_objects_dict.items():
                # Check if we already have YOLO classification for this bbox
                object_type = "unknown"
                category = "object"
                classification_confidence = 0.0
                
                # Try to find matching YOLO detection
                for yolo_rect, (yolo_type, yolo_cat, yolo_conf) in yolo_detections.items():
                    # Check if this tracked object overlaps with a YOLO detection
                    if self._rects_overlap((x, y, w, h), yolo_rect, threshold=0.5):
                        object_type = yolo_type
                        category = yolo_cat
                        classification_confidence = yolo_conf
                        break
                
                # If no YOLO match, try to classify (fallback)
                if object_type == "unknown":
                    object_type, category, classification_confidence = self.classify_object(frame, (x, y, w, h))
                
                # Only track humans, animals, and vehicles (filter out static objects)
                if category == "object" and object_type not in ["car", "motorcycle", "bicycle", "bus", "truck", "boat"]:
                    continue
                
                # Detect activity
                prev_bbox = self.prev_bboxes.get(track_id)
                activity = detect_activity(prev_bbox, (x, y, w, h), object_type)
                
                # Store current bbox for next frame
                self.prev_bboxes[track_id] = (x, y, w, h)
                
                # Initialize tracked object data
                tracked_obj = {
                    "track_id": int(track_id),
                    "bounding_box": {"x": int(x), "y": int(y), "width": int(w), "height": int(h)},
                    "object_type": object_type,
                    "category": category,
                    "classification_confidence": float(classification_confidence),
                    "activity": activity,
                    "name": None,
                    "confidence": None,
                    "has_face": False,
                    "face_bounding_box": None
                }
                
                # For humans, try to match with detected faces from full frame recognition
                if category == "human":
                    print(f"[Track #{track_id}] Human detected, searching for face match...")
                    
                    # Check if any of the full-frame faces overlap with this person box
                    best_face = None
                    best_overlap = 0
                    
                    for face in all_frame_faces:
                        face_bbox = face["bounding_box"]
                        face_rect = (face_bbox["x"], face_bbox["y"], face_bbox["width"], face_bbox["height"])
                        
                        # Check if face is within or overlaps with person box
                        # Calculate overlap ratio
                        fx, fy, fw, fh = face_rect
                        
                        # Check if face center is within person box
                        face_center_x = fx + fw // 2
                        face_center_y = fy + fh // 2
                        
                        if (x <= face_center_x <= x + w) and (y <= face_center_y <= y + h):
                            # Face is within person box
                            overlap = 1.0
                            if overlap > best_overlap:
                                best_overlap = overlap
                                best_face = face
                        elif self._rects_overlap((x, y, w, h), face_rect, threshold=0.2):
                            # Face overlaps with person box
                            overlap = 0.5
                            if overlap > best_overlap:
                                best_overlap = overlap
                                best_face = face
                    
                    if best_face:
                        # Found a matching face!
                        tracked_obj["name"] = best_face["name"] if best_face["name"] != "Unknown" else None
                        tracked_obj["confidence"] = best_face["confidence"]
                        tracked_obj["has_face"] = True
                        tracked_obj["face_bounding_box"] = best_face["bounding_box"]
                        
                        print(f"[Track #{track_id}] [OK] Matched with face: {best_face['name']} ({best_face['confidence']:.2f})")
                        
                        # Add to faces list for backward compatibility
                        all_faces.append({
                            "name": best_face["name"],
                            "confidence": best_face["confidence"],
                            "bounding_box": best_face["bounding_box"]
                        })
                    else:
                        print(f"[Track #{track_id}] [WARN] No face found within person box")
                
                tracked_objects.append(tracked_obj)
            
            # OCR removed per user request
            ocr_results = {}
            
            # Encode frame back to base64 for transmission
            _, buffer = cv2.imencode('.jpg', frame)
            frame_b64 = base64.b64encode(buffer).decode('utf-8')
            
            processing_time = int((time.time() - start_time) * 1000)
            
            print(f"\n[RESULT] Tracked Objects: {len(tracked_objects)}, Faces: {len(all_faces)}")
            print(f"[RESULT] Processing Time: {processing_time}ms")
            print(f"{'='*60}\n")
            
            return {
                "tracked_objects": tracked_objects,
                "faces": all_faces,
                "ocr": ocr_results,
                "frame_b64": frame_b64,
                "processing_time_ms": processing_time,
                "frame_count": self.frame_count
            }
            
        except Exception as e:
            print(f"[ERROR] Exception in process(): {e}")
            import traceback
            traceback.print_exc()
            # Return empty result on any error
            return {
                "tracked_objects": [],
                "faces": [],
                "ocr": {},
                "frame_b64": "",
                "processing_time_ms": int((time.time() - start_time) * 1000),
                "frame_count": self.frame_count
            }