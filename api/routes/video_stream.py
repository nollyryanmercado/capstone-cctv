"""
Video streaming via WebSocket (replaces MJPEG).
Provides real-time video frames as base64 encoded images.
"""

import asyncio
import logging

logger = logging.getLogger(__name__)

router = None  # No HTTP router needed

# Shared state for latest frame
_latest_frame_b64 = None


def set_latest_frame(frame_b64: str):
    """Update the latest frame (base64 encoded)"""
    global _latest_frame_b64
    _latest_frame_b64 = frame_b64


def get_latest_frame() -> str:
    """Get the latest frame (base64 encoded)"""
    return _latest_frame_b64
