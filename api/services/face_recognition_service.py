"""
FaceRecognitionService: matches face encodings against a known faces database.

Uses Euclidean distance (via face_recognition.face_distance) to compare
encodings and returns a RecognitionMatch with identity, confidence, and a
boolean recognized flag.

Confidence is computed as: confidence = 1.0 - distance
A face is considered recognized when distance <= threshold
(equivalently, confidence >= 1.0 - threshold).

Requirements: 3.3, 9.2, 9.5, 10.4, 10.5
"""

import json
import logging
import os
from dataclasses import dataclass
from typing import Dict, List, Optional

import numpy as np

logger = logging.getLogger(__name__)

# Default Euclidean-distance threshold below which a face is considered a match.
# Lowered for POC to be more lenient
DEFAULT_THRESHOLD = 0.8


@dataclass
class RecognitionMatch:
    """Result of a single face recognition attempt."""

    identity: Optional[str]   # Name of the matched person, or None if unknown
    confidence: float          # 0-1 score; higher is more confident
    recognized: bool           # True when distance <= threshold


class FaceRecognitionService:
    """
    Identifies faces by comparing their encodings against a known faces database.

    Parameters
    ----------
    threshold:
        Maximum Euclidean distance to consider a face as recognized.
        Default is 0.6 (matches the face_recognition library convention).
    """

    def __init__(self, threshold: float = DEFAULT_THRESHOLD) -> None:
        self.threshold = threshold

        # In-memory cache: list of (name, encoding) pairs
        self._known_names: List[str] = []
        self._known_encodings: List[np.ndarray] = []

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def recognize_face(self, face_encoding: np.ndarray) -> RecognitionMatch:
        """
        Match *face_encoding* against the loaded known faces database.

        Parameters
        ----------
        face_encoding:
            A 128-dimensional NumPy array produced by face_recognition.face_encodings().

        Returns
        -------
        RecognitionMatch
            - If a match is found (distance <= threshold): identity is the person's
              name, confidence = 1.0 - distance, recognized = True.
            - If no match is found or the database is empty: identity = None,
              confidence = 0.0, recognized = False.
        """
        if not self._known_encodings:
            return RecognitionMatch(identity=None, confidence=0.0, recognized=False)

        try:
            # Use mock face recognition for POC (no dlib/Visual Studio required)
            from api.services import mock_face_recognition as face_recognition

            distances = face_recognition.face_distance(self._known_encodings, face_encoding)
        except Exception as exc:  # noqa: BLE001
            logger.error("face_distance computation failed: %s", exc, exc_info=True)
            return RecognitionMatch(identity=None, confidence=0.0, recognized=False)

        best_idx = int(np.argmin(distances))
        best_distance = float(distances[best_idx])
        confidence = max(0.0, 1.0 - best_distance)

        if best_distance <= self.threshold:
            return RecognitionMatch(
                identity=self._known_names[best_idx],
                confidence=confidence,
                recognized=True,
            )

        return RecognitionMatch(identity=None, confidence=confidence, recognized=False)

    def load_known_faces(self, faces_dir: str) -> None:
        """
        Load pre-computed face encodings from *faces_dir* into memory.

        Expected directory layout::

            faces_dir/
              ├── john_doe.npy        # 128-d face encoding as a NumPy array
              ├── jane_smith.npy
              └── metadata.json       # optional; maps stem → {"name": "..."}

        If *metadata.json* is present, the ``"name"`` field is used as the
        display name; otherwise the file stem (e.g. ``"john_doe"``) is used.

        Parameters
        ----------
        faces_dir:
            Path to the directory containing ``.npy`` encoding files.
        """
        names: List[str] = []
        encodings: List[np.ndarray] = []

        if not os.path.isdir(faces_dir):
            logger.warning("load_known_faces: directory not found: %s", faces_dir)
            self._known_names = names
            self._known_encodings = encodings
            return

        # Load optional metadata
        metadata: Dict[str, dict] = {}
        metadata_path = os.path.join(faces_dir, "metadata.json")
        if os.path.isfile(metadata_path):
            try:
                with open(metadata_path, "r", encoding="utf-8") as fh:
                    metadata = json.load(fh)
            except Exception as exc:  # noqa: BLE001
                logger.warning("Could not read metadata.json: %s", exc)

        # Load .npy encoding files
        for filename in sorted(os.listdir(faces_dir)):
            if not filename.endswith(".npy"):
                continue

            stem = filename[:-4]  # strip ".npy"
            filepath = os.path.join(faces_dir, filename)

            try:
                encoding = np.load(filepath)
            except Exception as exc:  # noqa: BLE001
                logger.warning("Could not load encoding file %s: %s", filepath, exc)
                continue

            # Resolve display name from metadata or fall back to file stem
            display_name: str = stem
            if stem in metadata and isinstance(metadata[stem], dict):
                display_name = metadata[stem].get("name", stem)

            names.append(display_name)
            encodings.append(encoding)

        logger.info("Loaded %d known face(s) from %s", len(encodings), faces_dir)

        # Replace cache atomically
        self._known_names = names
        self._known_encodings = encodings
