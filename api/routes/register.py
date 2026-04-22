"""
POST /api/v1/register endpoint.

Accepts a face image and a name, generates a face encoding, and saves it
to the known_faces database.
"""

import io
import json
import logging
import os
from pathlib import Path
from typing import Optional

import numpy as np
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

logger = logging.getLogger(__name__)

router = APIRouter()

# Path to known faces directory
KNOWN_FACES_DIR = Path(__file__).parent.parent / "known_faces"

# Magic bytes for format validation
_JPEG_MAGIC = b"\xff\xd8\xff"
_PNG_MAGIC = b"\x89PNG\r\n\x1a\n"


def _check_magic_bytes(data: bytes) -> bool:
    """Return True if *data* starts with JPEG or PNG magic bytes."""
    return data[:3] == _JPEG_MAGIC or data[:8] == _PNG_MAGIC


class RegisterResponse(BaseModel):
    """Response for successful registration."""
    success: bool
    name: str
    message: str


@router.post(
    "/register",
    response_model=RegisterResponse,
    responses={
        400: {"description": "Invalid image format or missing name"},
        500: {"description": "Failed to process or save face encoding"},
    },
    summary="Register a new face in the known faces database",
)
async def register_face(
    name: str = Form(...),
    image: UploadFile = File(...),
) -> RegisterResponse:
    """
    Register a new person's face.

    - Accepts a name (string) and an image (JPEG or PNG)
    - Generates a face encoding using face_recognition library
    - Saves the encoding as {name}.npy in the known_faces directory
    - Updates metadata.json with the person's information
    """
    # Validate name
    if not name or not name.strip():
        raise HTTPException(status_code=400, detail="Name is required")

    name = name.strip()

    # Validate content-type
    content_type = (image.content_type or "").lower().split(";")[0].strip()
    if content_type not in {"image/jpeg", "image/png"}:
        raise HTTPException(
            status_code=400,
            detail="Invalid image format. Supported formats: JPEG, PNG",
        )

    # Read image bytes
    raw = await image.read()

    # Validate magic bytes
    if not _check_magic_bytes(raw):
        raise HTTPException(
            status_code=400,
            detail="Invalid image format. Supported formats: JPEG, PNG",
        )

    # Decode image
    from PIL import Image as PILImage
    
    try:
        pil_image = PILImage.open(io.BytesIO(raw)).convert("RGB")
        image_array: np.ndarray = np.array(pil_image)
    except Exception as exc:
        logger.error("Failed to decode image: %s", exc, exc_info=True)
        raise HTTPException(status_code=400, detail="Could not decode image data.")

    # Generate face encoding
    try:
        # Use mock face recognition for POC (no dlib/Visual Studio required)
        from api.services import mock_face_recognition as face_recognition

        face_locations = face_recognition.face_locations(image_array, model="hog")

        if not face_locations:
            raise HTTPException(
                status_code=400,
                detail="No face detected in the image. Please provide a clear photo with one face.",
            )

        if len(face_locations) > 1:
            raise HTTPException(
                status_code=400,
                detail="Multiple faces detected. Please provide an image with only one face.",
            )

        # Generate encoding for the single detected face
        encodings = face_recognition.face_encodings(image_array, face_locations)

        if not encodings:
            raise HTTPException(
                status_code=500,
                detail="Failed to generate face encoding.",
            )

        encoding = encodings[0]

    except ImportError:
        raise HTTPException(
            status_code=500,
            detail="Face recognition library not installed. Cannot register faces.",
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Face encoding failed: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to process face: {str(exc)}",
        )

    # Save encoding to known_faces directory
    try:
        # Create directories if they don't exist
        KNOWN_FACES_DIR.mkdir(parents=True, exist_ok=True)
        photos_dir = Path(__file__).parent.parent / "registered_photos"
        photos_dir.mkdir(parents=True, exist_ok=True)

        # Sanitize filename (replace spaces and special chars)
        safe_name = "".join(c if c.isalnum() or c in (" ", "_") else "_" for c in name)
        safe_name = safe_name.replace(" ", "_").lower()

        # Save encoding as .npy file
        encoding_path = KNOWN_FACES_DIR / f"{safe_name}.npy"
        np.save(encoding_path, encoding)

        # Save original photo as JPEG
        photo_path = photos_dir / f"{safe_name}.jpg"
        pil_image.save(photo_path, "JPEG", quality=90)

        # Update metadata.json
        metadata_path = KNOWN_FACES_DIR / "metadata.json"
        metadata = {}

        if metadata_path.exists():
            try:
                with open(metadata_path, "r", encoding="utf-8") as f:
                    metadata = json.load(f)
            except Exception as exc:
                logger.warning("Could not read existing metadata.json: %s", exc)

        metadata[safe_name] = {
            "name": name,
            "registered_at": __import__("datetime").datetime.now().isoformat(),
        }

        with open(metadata_path, "w", encoding="utf-8") as f:
            json.dump(metadata, f, indent=2)

        # Reload known faces in the recognition service
        from api.routes.recognize import _recognition_service
        _recognition_service.load_known_faces(str(KNOWN_FACES_DIR))

        logger.info("Registered new face: %s (saved as %s)", name, safe_name)

        return RegisterResponse(
            success=True,
            name=name,
            message=f"Successfully registered {name}",
        )

    except Exception as exc:
        logger.error("Failed to save face encoding: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to save face data: {str(exc)}",
        )
