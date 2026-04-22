"""
User management endpoints.

GET /api/v1/users - List all registered users
DELETE /api/v1/users/{name} - Delete a registered user
"""

import json
import logging
from pathlib import Path
from typing import List

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel

logger = logging.getLogger(__name__)

router = APIRouter()

# Paths
KNOWN_FACES_DIR = Path(__file__).parent.parent / "known_faces"
PHOTOS_DIR = Path(__file__).parent.parent / "registered_photos"


class User(BaseModel):
    """User information."""
    name: str
    safe_name: str
    registered_at: str
    has_photo: bool


class UsersResponse(BaseModel):
    """Response for listing users."""
    users: List[User]


@router.get(
    "/users",
    response_model=UsersResponse,
    summary="List all registered users",
)
async def list_users() -> UsersResponse:
    """
    List all registered users from metadata.json.
    """
    metadata_path = KNOWN_FACES_DIR / "metadata.json"

    if not metadata_path.exists():
        return UsersResponse(users=[])

    try:
        with open(metadata_path, "r", encoding="utf-8") as f:
            metadata = json.load(f)

        users = []
        for safe_name, data in metadata.items():
            photo_path = PHOTOS_DIR / f"{safe_name}.jpg"
            users.append(
                User(
                    name=data["name"],
                    safe_name=safe_name,
                    registered_at=data["registered_at"],
                    has_photo=photo_path.exists(),
                )
            )

        return UsersResponse(users=users)

    except Exception as exc:
        logger.error("Failed to read metadata: %s", exc, exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to load users")


@router.get(
    "/users/{safe_name}/photo",
    summary="Get user photo",
)
async def get_user_photo(safe_name: str):
    """
    Get the photo for a registered user.
    """
    photo_path = PHOTOS_DIR / f"{safe_name}.jpg"

    if not photo_path.exists():
        raise HTTPException(status_code=404, detail="Photo not found")

    return FileResponse(photo_path, media_type="image/jpeg")


@router.post(
    "/users/reload",
    summary="Reload known faces database",
)
async def reload_known_faces():
    """
    Reload the known faces database in the recognition service.
    Useful after manual changes to the known_faces directory.
    """
    try:
        from api.routes.recognize import _recognition_service
        _recognition_service.load_known_faces(str(KNOWN_FACES_DIR))
        
        return {"success": True, "message": "Known faces database reloaded"}
    except Exception as exc:
        logger.error("Failed to reload known faces: %s", exc, exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to reload known faces")


@router.delete(
    "/users/{safe_name}",
    summary="Delete a registered user",
)
async def delete_user(safe_name: str):
    """
    Delete a user by removing their encoding, photo, and metadata entry.
    Also reloads the recognition service to update known faces.
    """
    metadata_path = KNOWN_FACES_DIR / "metadata.json"

    if not metadata_path.exists():
        raise HTTPException(status_code=404, detail="User not found")

    try:
        # Read metadata
        with open(metadata_path, "r", encoding="utf-8") as f:
            metadata = json.load(f)

        if safe_name not in metadata:
            raise HTTPException(status_code=404, detail="User not found")

        # Delete encoding file
        encoding_path = KNOWN_FACES_DIR / f"{safe_name}.npy"
        if encoding_path.exists():
            encoding_path.unlink()

        # Delete photo
        photo_path = PHOTOS_DIR / f"{safe_name}.jpg"
        if photo_path.exists():
            photo_path.unlink()

        # Remove from metadata
        del metadata[safe_name]

        # Save updated metadata
        with open(metadata_path, "w", encoding="utf-8") as f:
            json.dump(metadata, f, indent=2)

        # Reload known faces in the recognition service
        from api.routes.recognize import _recognition_service
        _recognition_service.load_known_faces(str(KNOWN_FACES_DIR))

        logger.info("Deleted user: %s", safe_name)

        return {"success": True, "message": f"User {safe_name} deleted"}

    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Failed to delete user: %s", exc, exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to delete user")
