"""
Pydantic models for the Recognition API request/response validation.

Requirements: 3.4, 9.4, 9.5
"""

from typing import List, Optional

from pydantic import BaseModel, Field


class FaceLocationModel(BaseModel):
    """Normalized face bounding box coordinates (all values in 0-1 range)."""

    top: float = Field(ge=0.0, le=1.0)
    right: float = Field(ge=0.0, le=1.0)
    bottom: float = Field(ge=0.0, le=1.0)
    left: float = Field(ge=0.0, le=1.0)


class DetectedFaceModel(BaseModel):
    """A single detected (and optionally recognized) face."""

    location: FaceLocationModel
    identity: Optional[str] = None
    confidence: float = Field(ge=0.0, le=1.0)
    recognized: bool


class RecognizeResponse(BaseModel):
    """Response returned by POST /api/v1/recognize."""

    faces: List[DetectedFaceModel]
    processing_time_ms: int
    face_count: int


class ErrorResponse(BaseModel):
    """Standard error response body."""

    error: str
    detail: Optional[str] = None
    status_code: int
