"""
POST /api/v1/register endpoint.
"""

import io
import json
import logging
from pathlib import Path

import numpy as np
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

logger = logging.getLogger(__name__)
router = APIRouter()

KNOWN_FACES_DIR = Path(__file__).parent.parent / "known_faces"
PHOTOS_DIR = Path(__file__).parent.parent / "registered_photos"

_JPEG_MAGIC = b"\xff\xd8\xff"
_PNG_MAGIC = b"\x89PNG\r\n\x1a\n"


def _check_magic_bytes(data: bytes) -> bool:
    return data[:3] == _JPEG_MAGIC or data[:8] == _PNG_MAGIC


def _save_face(name: str, pil_image, image_array: np.ndarray) -> dict:
    """Shared logic: save photo, update metadata, retrain recognizer."""
    from api.services import mock_face_recognition as face_recognition

    face_locations = face_recognition.face_locations(image_array, model="hog")
    if not face_locations:
        raise HTTPException(status_code=400, detail="No face detected. Please provide a clear photo.")
    if len(face_locations) > 1:
        raise HTTPException(status_code=400, detail="Multiple faces detected. Use a photo with one face.")

    encodings = face_recognition.face_encodings(image_array, face_locations)
    if not encodings:
        raise HTTPException(status_code=500, detail="Failed to generate face encoding.")
    encoding = encodings[0]

    KNOWN_FACES_DIR.mkdir(parents=True, exist_ok=True)
    PHOTOS_DIR.mkdir(parents=True, exist_ok=True)

    safe_name = "".join(c if c.isalnum() or c in (" ", "_") else "_" for c in name)
    safe_name = safe_name.replace(" ", "_").lower()

    np.save(KNOWN_FACES_DIR / f"{safe_name}.npy", encoding)
    pil_image.save(PHOTOS_DIR / f"{safe_name}.jpg", "JPEG", quality=90)

    metadata_path = KNOWN_FACES_DIR / "metadata.json"
    metadata = {}
    if metadata_path.exists():
        try:
            with open(metadata_path) as f:
                metadata = json.load(f)
        except Exception:
            pass

    import datetime
    metadata[safe_name] = {"name": name, "registered_at": datetime.datetime.now().isoformat()}
    with open(metadata_path, "w") as f:
        json.dump(metadata, f, indent=2)

    # Reload mock service
    from api.routes.recognize import _recognition_service
    _recognition_service.load_known_faces(str(KNOWN_FACES_DIR))

    # Retrain MediaPipe face recognizer
    try:
        from api.services.mediapipe_face_recognition import retrain
        retrain()
        logger.info(f"Retrained recognizer after registering: {name}")
    except Exception as e:
        logger.warning(f"Retrain failed: {e}")

    logger.info(f"Registered: {name} as {safe_name}")
    return {"safe_name": safe_name}


class RegisterResponse(BaseModel):
    success: bool
    name: str
    message: str


class RegisterBase64Request(BaseModel):
    name: str
    image: str  # base64 encoded


@router.post("/register/base64", response_model=RegisterResponse)
async def register_face_base64(request: RegisterBase64Request) -> RegisterResponse:
    if not request.name or not request.name.strip():
        raise HTTPException(status_code=400, detail="Name is required")
    name = request.name.strip()

    try:
        import base64
        image_data = base64.b64decode(request.image)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 image data")

    if not _check_magic_bytes(image_data):
        raise HTTPException(status_code=400, detail="Invalid image format. Use JPEG or PNG.")

    from PIL import Image as PILImage
    try:
        pil_image = PILImage.open(io.BytesIO(image_data)).convert("RGB")
        image_array = np.array(pil_image)
    except Exception as exc:
        logger.error("Failed to decode image: %s", exc)
        raise HTTPException(status_code=400, detail="Could not decode image data.")

    try:
        _save_face(name, pil_image, image_array)
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Registration failed: %s", exc)
        raise HTTPException(status_code=500, detail=f"Failed to save face data: {exc}")

    return RegisterResponse(success=True, name=name, message=f"Successfully registered {name}")


@router.post("/register", response_model=RegisterResponse)
async def register_face(name: str = Form(...), image: UploadFile = File(...)) -> RegisterResponse:
    if not name or not name.strip():
        raise HTTPException(status_code=400, detail="Name is required")
    name = name.strip()

    content_type = (image.content_type or "").lower().split(";")[0].strip()
    if content_type not in {"image/jpeg", "image/png"}:
        raise HTTPException(status_code=400, detail="Invalid image format. Use JPEG or PNG.")

    raw = await image.read()
    if not _check_magic_bytes(raw):
        raise HTTPException(status_code=400, detail="Invalid image format.")

    from PIL import Image as PILImage
    try:
        pil_image = PILImage.open(io.BytesIO(raw)).convert("RGB")
        image_array = np.array(pil_image)
    except Exception as exc:
        logger.error("Failed to decode image: %s", exc)
        raise HTTPException(status_code=400, detail="Could not decode image data.")

    try:
        _save_face(name, pil_image, image_array)
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Registration failed: %s", exc)
        raise HTTPException(status_code=500, detail=f"Failed to save face data: {exc}")

    return RegisterResponse(success=True, name=name, message=f"Successfully registered {name}")
