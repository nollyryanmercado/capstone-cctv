"""
POST /api/v1/recognize endpoint.

Accepts a multipart/form-data image upload (JPEG or PNG), runs face detection
and recognition, and returns a RecognizeResponse JSON payload.

Requirements: 3.1, 3.2, 3.3, 3.4, 3.6, 5.1, 5.2, 9.3, 9.4
"""

import io
import logging
import time
from typing import List

import numpy as np
from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from api.models.schemas import DetectedFaceModel, FaceLocationModel, RecognizeResponse
from api.services.face_detection import FaceDetectionService, FaceLocation
from api.services.face_recognition_service import FaceRecognitionService

logger = logging.getLogger(__name__)

router = APIRouter()

# Maximum allowed upload size: 10 MB
MAX_IMAGE_BYTES = 10 * 1024 * 1024

# Allowed MIME types
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png"}

# Magic bytes for format validation
_JPEG_MAGIC = b"\xff\xd8\xff"
_PNG_MAGIC = b"\x89PNG\r\n\x1a\n"

# Module-level service singletons (can be replaced in tests via dependency injection)
_detection_service = FaceDetectionService()
_recognition_service = FaceRecognitionService()


def _check_magic_bytes(data: bytes) -> bool:
    """Return True if *data* starts with JPEG or PNG magic bytes."""
    return data[:3] == _JPEG_MAGIC or data[:8] == _PNG_MAGIC


def _format_face(location: FaceLocation, identity, confidence: float, recognized: bool) -> DetectedFaceModel:
    """Build a DetectedFaceModel from service outputs."""
    return DetectedFaceModel(
        location=FaceLocationModel(
            top=max(0.0, min(1.0, location.top)),
            right=max(0.0, min(1.0, location.right)),
            bottom=max(0.0, min(1.0, location.bottom)),
            left=max(0.0, min(1.0, location.left)),
        ),
        identity=identity,
        confidence=max(0.0, min(1.0, confidence)),
        recognized=recognized,
    )


@router.post(
    "/recognize",
    response_model=RecognizeResponse,
    responses={
        400: {"description": "Invalid image format"},
        413: {"description": "Image too large"},
        401: {"description": "Unauthorized"},
    },
    summary="Detect and recognize faces in an uploaded image",
)
async def recognize(image: UploadFile = File(...)) -> RecognizeResponse:
    """
    Detect and recognize faces in the uploaded image.

    - Accepts JPEG or PNG images only (validated by content-type and magic bytes).
    - Rejects images larger than 10 MB with HTTP 413.
    - Returns a RecognizeResponse with all detected faces, processing time, and face count.
    """
    # --- 1. Validate content-type header ---
    content_type = (image.content_type or "").lower().split(";")[0].strip()
    if content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Invalid image format. Supported formats: JPEG, PNG",
        )

    # --- 2. Read image bytes ---
    raw = await image.read()

    # --- 3. Validate size ---
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Image too large. Maximum allowed size is {MAX_IMAGE_BYTES // (1024 * 1024)} MB.",
        )

    # --- 4. Validate magic bytes ---
    if not _check_magic_bytes(raw):
        raise HTTPException(
            status_code=400,
            detail="Invalid image format. Supported formats: JPEG, PNG",
        )

    # --- 5. Decode image with Pillow ---
    try:
        from PIL import Image as PILImage  # lazy import

        pil_image = PILImage.open(io.BytesIO(raw)).convert("RGB")
        image_array: np.ndarray = np.array(pil_image)
    except Exception as exc:
        logger.error("Failed to decode image: %s", exc, exc_info=True)
        raise HTTPException(status_code=400, detail="Could not decode image data.")

    # --- 6. Run detection + recognition pipeline ---
    start_time = time.monotonic()

    face_locations = _detection_service.detect_faces(image_array)

    detected_faces: List[DetectedFaceModel] = []

    if face_locations:
        try:
            # Use mock face recognition for POC (no dlib/Visual Studio required)
            from api.services import mock_face_recognition as face_recognition

            # Generate encodings for all detected faces in one call
            encodings = face_recognition.face_encodings(
                image_array,
                [
                    (
                        int(loc.top * image_array.shape[0]),
                        int(loc.right * image_array.shape[1]),
                        int(loc.bottom * image_array.shape[0]),
                        int(loc.left * image_array.shape[1]),
                    )
                    for loc in face_locations
                ],
            )
        except Exception as exc:
            logger.error("face_encodings failed: %s", exc, exc_info=True)
            encodings = [None] * len(face_locations)

        for loc, encoding in zip(face_locations, encodings):
            if encoding is not None:
                match = _recognition_service.recognize_face(encoding)
                detected_faces.append(
                    _format_face(loc, match.identity, match.confidence, match.recognized)
                )
            else:
                detected_faces.append(_format_face(loc, None, 0.0, False))

    elapsed_ms = int((time.monotonic() - start_time) * 1000)

    return RecognizeResponse(
        faces=detected_faces,
        processing_time_ms=elapsed_ms,
        face_count=len(detected_faces),
    )
