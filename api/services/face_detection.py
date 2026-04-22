"""
FaceDetectionService: detects faces in images using the face_recognition library.

Uses HOG-based detection for CPU efficiency and returns face locations as
normalized coordinates (0-1 range) relative to image dimensions.
"""

import logging
from dataclasses import dataclass
from typing import List

import numpy as np

logger = logging.getLogger(__name__)


@dataclass
class FaceLocation:
    """Normalized face bounding box coordinates (all values in 0-1 range)."""

    top: float
    right: float
    bottom: float
    left: float


class FaceDetectionService:
    """
    Detects faces in images using the face_recognition library (HOG model).

    All returned coordinates are normalized to the 0-1 range relative to the
    image dimensions so that callers are independent of the original resolution.
    """

    def detect_faces(self, image: np.ndarray) -> List[FaceLocation]:
        """
        Detect all faces in *image* and return their locations.

        Parameters
        ----------
        image:
            A NumPy array representing the image (H x W x C, uint8, RGB).

        Returns
        -------
        List[FaceLocation]
            Normalized bounding boxes for every detected face.
            Returns an empty list when no faces are found.
            Returns an empty list when *image* is invalid/corrupt.
        """
        if not self._is_valid_image(image):
            logger.warning("detect_faces received invalid image data; returning empty list.")
            return []

        try:
            # Use mock face recognition for POC (no dlib/Visual Studio required)
            from api.services import mock_face_recognition as face_recognition

            height, width = image.shape[:2]

            # HOG model is CPU-efficient; "cnn" would require a GPU
            raw_locations = face_recognition.face_locations(image, model="hog")

            if not raw_locations:
                return []

            return [
                FaceLocation(
                    top=top / height,
                    right=right / width,
                    bottom=bottom / height,
                    left=left / width,
                )
                for top, right, bottom, left in raw_locations
            ]

        except Exception as exc:  # noqa: BLE001
            logger.error("Face detection failed: %s", exc, exc_info=True)
            return []

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _is_valid_image(image: object) -> bool:
        """Return True only when *image* is a non-empty 3-D NumPy array."""
        if not isinstance(image, np.ndarray):
            return False
        if image.ndim != 3:
            return False
        if image.size == 0:
            return False
        return True
