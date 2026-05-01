"""
Face recognition using MediaPipe FaceLandmarker.
Extracts 468 3D landmarks as a feature vector, compares with cosine similarity.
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
MODEL_PATH = Path(__file__).parent.parent / "face_landmarker.task"

_landmarker = None
_known_embeddings: list[tuple[str, np.ndarray]] = []  # (name, embedding)


def _get_landmarker():
    global _landmarker
    if _landmarker is not None:
        return _landmarker
    if not MODEL_PATH.exists():
        logger.error("face_landmarker.task not found")
        return None
    try:
        import mediapipe as mp
        from mediapipe.tasks.python import vision, BaseOptions
        options = vision.FaceLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=str(MODEL_PATH)),
            running_mode=vision.RunningMode.IMAGE,
            num_faces=5,
            output_face_blendshapes=False,
            output_facial_transformation_matrixes=False,
        )
        _landmarker = vision.FaceLandmarker.create_from_options(options)
        logger.info("FaceLandmarker initialized")
        return _landmarker
    except Exception as e:
        logger.error(f"Failed to init FaceLandmarker: {e}")
        return None


def _extract_embedding(img_bgr: np.ndarray) -> np.ndarray | None:
    """Extract normalized landmark embedding from a BGR image."""
    lm = _get_landmarker()
    if lm is None:
        return None
    try:
        import mediapipe as mp
        rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
        result = lm.detect(mp_image)
        if not result.face_landmarks:
            return None
        # Flatten all 478 landmarks (x, y, z) into a vector
        lms = result.face_landmarks[0]
        vec = np.array([[l.x, l.y, l.z] for l in lms], dtype=np.float32).flatten()
        # Normalize
        norm = np.linalg.norm(vec)
        if norm > 0:
            vec = vec / norm
        return vec
    except Exception as e:
        logger.error(f"Embedding extraction failed: {e}")
        return None


def train():
    """Load registered photos and compute embeddings."""
    global _known_embeddings
    _known_embeddings = []

    if not PHOTOS_DIR.exists():
        return

    meta_path = KNOWN_FACES_DIR / "metadata.json"
    if not meta_path.exists():
        return

    with open(meta_path) as f:
        metadata = json.load(f)

    for safe_name, info in metadata.items():
        photo_path = PHOTOS_DIR / f"{safe_name}.jpg"
        if not photo_path.exists():
            continue
        img = cv2.imread(str(photo_path))
        if img is None:
            continue
        emb = _extract_embedding(img)
        if emb is not None:
            _known_embeddings.append((info["name"], emb))
            logger.info(f"Loaded embedding for: {info['name']}")
        else:
            logger.warning(f"No face found in photo for: {info['name']}")

    logger.info(f"Loaded {len(_known_embeddings)} face embedding(s)")


def recognize(frame_bytes: bytes) -> list[dict]:
    """Detect and recognize faces. Returns list of {name, confidence, bounding_box}."""
    global _known_embeddings

    if not _known_embeddings:
        train()

    nparr = np.frombuffer(frame_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        return []

    # Detect faces with OpenCV for bounding boxes
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    detected = cascade.detectMultiScale(gray, 1.1, 3, minSize=(30, 30))

    results = []
    for (x, y, w, h) in detected:
        # Crop face region with some padding
        pad = int(min(w, h) * 0.2)
        x1 = max(0, x - pad)
        y1 = max(0, y - pad)
        x2 = min(img.shape[1], x + w + pad)
        y2 = min(img.shape[0], y + h + pad)
        face_crop = img[y1:y2, x1:x2]

        emb = _extract_embedding(face_crop)

        name = "Unknown"
        confidence = 0.0

        if emb is not None and _known_embeddings:
            best_sim = -1.0
            best_name = "Unknown"
            for known_name, known_emb in _known_embeddings:
                sim = float(np.dot(emb, known_emb))  # cosine similarity (both normalized)
                if sim > best_sim:
                    best_sim = sim
                    best_name = known_name

            # Threshold: >0.85 = match
            if best_sim > 0.85:
                name = best_name
                confidence = round(best_sim, 2)
            else:
                name = "Unknown"
                confidence = round(max(0.0, best_sim), 2)

        results.append({
            "name": name,
            "confidence": confidence,
            "bounding_box": {"x": int(x), "y": int(y), "width": int(w), "height": int(h)},
        })

    return results


def retrain():
    global _known_embeddings
    _known_embeddings = []
    train()
