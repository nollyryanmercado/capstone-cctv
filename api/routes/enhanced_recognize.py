"""
Enhanced recognition endpoint with MediaPipe.
Real-time face detection, pose estimation, and action recognition.
"""

import io
import logging
import time
from typing import List, Dict, Any

import numpy as np
from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from pydantic import BaseModel

logger = logging.getLogger(__name__)

router = APIRouter()

# Maximum allowed upload size: 10 MB
MAX_IMAGE_BYTES = 10 * 1024 * 1024

# Allowed MIME types
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png"}

# Magic bytes for format validation
_JPEG_MAGIC = b"\xff\xd8\xff"
_PNG_MAGIC = b"\x89PNG\r\n\x1a\n"

class PoseData(BaseModel):
    pose: List[Dict[str, float]] = None
    action: str
    confidence: float = 0.0

class EnhancedFaceModel(BaseModel):
    name: str
    confidence: float
    bounding_box: Dict[str, int]

class EnhancedRecognizeResponse(BaseModel):
    faces: List[EnhancedFaceModel]
    pose: PoseData
    message: str
    processing_time_ms: int

def _check_magic_bytes(data: bytes) -> bool:
    """Return True if data starts with JPEG or PNG magic bytes."""
    return data[:3] == _JPEG_MAGIC or data[:8] == _PNG_MAGIC

@router.post(
    "/enhanced-recognize",
    response_model=EnhancedRecognizeResponse,
    responses={
        400: {"description": "Invalid image format"},
        413: {"description": "Image too large"},
        401: {"description": "Unauthorized"},
    },
    summary="Enhanced face detection with pose estimation and action recognition",
)
async def enhanced_recognize(image: UploadFile = File(...)) -> EnhancedRecognizeResponse:
    """
    Enhanced recognition with MediaPipe:
    - Face detection and recognition
    - Human pose estimation
    - Action/gesture recognition
    - Real-time performance
    """
    # Validate content-type header
    content_type = (image.content_type or "").lower().split(";")[0].strip()
    if content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Invalid image format. Supported formats: JPEG, PNG",
        )

    # Read image bytes
    raw = await image.read()

    # Validate size
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Image too large. Maximum allowed size is {MAX_IMAGE_BYTES // (1024 * 1024)} MB.",
        )

    # Validate magic bytes
    if not _check_magic_bytes(raw):
        raise HTTPException(
            status_code=400,
            detail="Invalid image format. Supported formats: JPEG, PNG",
        )

    # Process with MediaPipe
    start_time = time.monotonic()
    
    try:
        from api.services.mediapipe_recognition import recognize_faces_in_image
        
        result = recognize_faces_in_image(raw)
        
        # Format response
        faces = []
        for face in result.get("faces", []):
            faces.append(EnhancedFaceModel(
                name=face["name"],
                confidence=face["confidence"],
                bounding_box=face["bounding_box"]
            ))
        
        pose_info = result.get("pose", {})
        pose_data = PoseData(
            pose=pose_info.get("pose"),
            action=pose_info.get("action", "No action detected"),
            confidence=pose_info.get("confidence", 0.0)
        )
        
        elapsed_ms = int((time.monotonic() - start_time) * 1000)
        
        return EnhancedRecognizeResponse(
            faces=faces,
            pose=pose_data,
            message=result.get("message", "Processing complete"),
            processing_time_ms=elapsed_ms
        )
        
    except ImportError:
        # Fallback if MediaPipe not installed
        raise HTTPException(
            status_code=500,
            detail="MediaPipe not installed. Run: pip install mediapipe opencv-python"
        )
    except Exception as exc:
        logger.error("Enhanced recognition failed: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Recognition failed: {str(exc)}"
        )