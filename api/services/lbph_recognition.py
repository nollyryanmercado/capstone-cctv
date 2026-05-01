"""
LBPH-based face recognition using OpenCV.
Trains on registered photos and matches live frames.
"""

import json
import logging
import os
from pathlib import Path

import cv2
import numpy as np

logger = logging.getLogger(__name__)

KNOWN_FACES_DIR = Path(__file__).parent.parent / "known_faces"
PHOTOS_DIR = Path(__file__).parent.parent / "registered_photos"

# Module-level recognizer and label map
_recognizer = None
_label_to_name: dict[int, str] = {}


def _get_face_cascade():
    return cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")


def train():
    """Train LBPH recognizer from registered photos."""
    global _recognizer, _label_to_name

    if not PHOTOS_DIR.exists():
        logger.warning("No registered_photos directory found")
        return

    # Load metadata for name mapping
    metadata = {}
    meta_path = KNOWN_FACES_DIR / "metadata.json"
    if meta_path.exists():
        with open(meta_path) as f:
            metadata = json.load(f)

    faces, labels = [], []
    label_map: dict[int, str] = {}
    cascade = _get_face_cascade()

    for idx, (safe_name, info) in enumerate(metadata.items()):
        photo_path = PHOTOS_DIR / f"{safe_name}.jpg"
        if not photo_path.exists():
            continue

        img = cv2.imread(str(photo_path))
        if img is None:
            continue

        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        detected = cascade.detectMultiScale(gray, 1.1, 5, minSize=(30, 30))

        if len(detected) == 0:
            # Use full image if no face detected
            resized = cv2.resize(gray, (100, 100))
            faces.append(resized)
            labels.append(idx)
        else:
            x, y, w, h = detected[0]
            face_roi = cv2.resize(gray[y:y+h, x:x+w], (100, 100))
            faces.append(face_roi)
            labels.append(idx)

        label_map[idx] = info["name"]
        logger.info(f"Trained on: {info['name']}")

    if not faces:
        logger.warning("No faces to train on")
        _recognizer = None
        _label_to_name = {}
        return

    recognizer = cv2.face.LBPHFaceRecognizer_create()
    recognizer.train(faces, np.array(labels))
    _recognizer = recognizer
    _label_to_name = label_map
    logger.info(f"LBPH trained on {len(faces)} face(s): {list(label_map.values())}")


def recognize(frame_bytes: bytes) -> list[dict]:
    """
    Detect and recognize faces in a JPEG frame.
    Returns list of {name, confidence, bounding_box}.
    """
    global _recognizer, _label_to_name

    # Auto-train if not trained yet
    if _recognizer is None:
        train()

    nparr = np.frombuffer(frame_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        return []

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    h, w = img.shape[:2]
    cascade = _get_face_cascade()
    detected = cascade.detectMultiScale(gray, 1.1, 3, minSize=(20, 20))

    results = []
    for (x, y, fw, fh) in detected:
        face_roi = cv2.resize(gray[y:y+fh, x:x+fw], (100, 100))

        if _recognizer is not None and _label_to_name:
            label, dist = _recognizer.predict(face_roi)
            # LBPH distance: lower = better match. <80 = good match
            if dist < 80:
                name = _label_to_name.get(label, "Unknown")
                confidence = max(0.0, min(1.0, 1.0 - dist / 100))
            else:
                name = "Unknown"
                confidence = 0.3
        else:
            name = "Unknown"
            confidence = 0.3

        results.append({
            "name": name,
            "confidence": round(confidence, 2),
            "bounding_box": {"x": int(x), "y": int(y), "width": int(fw), "height": int(fh)},
        })

    return results


def retrain():
    """Force retrain — call after new registration."""
    global _recognizer
    _recognizer = None
    train()
