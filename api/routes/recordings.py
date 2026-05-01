"""
Recording management API endpoints.
Handles saving, listing, and serving recorded video files.
"""

import os
import json
from datetime import datetime
from pathlib import Path
from typing import List, Dict
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

# Import mobile broadcaster (will be available after main.py loads)
mobile_broadcaster = None

def get_mobile_broadcaster():
    """Get mobile broadcaster instance"""
    global mobile_broadcaster
    if mobile_broadcaster is None:
        try:
            from .mobile_events import mobile_broadcaster as mb
            mobile_broadcaster = mb
        except ImportError:
            pass
    return mobile_broadcaster

# Recordings directory
RECORDINGS_DIR = Path("recordings")
RECORDINGS_DIR.mkdir(exist_ok=True)

# Metadata file
METADATA_FILE = RECORDINGS_DIR / "metadata.json"


def load_metadata() -> Dict:
    """Load recordings metadata."""
    if METADATA_FILE.exists():
        with open(METADATA_FILE, 'r') as f:
            return json.load(f)
    return {"recordings": []}


def save_metadata(metadata: Dict):
    """Save recordings metadata."""
    with open(METADATA_FILE, 'w') as f:
        json.dump(metadata, f, indent=2)


def add_recording_metadata(filename: str, trigger: str, duration: float, persons: List[str]):
    """Add metadata for a new recording."""
    metadata = load_metadata()
    
    file_path = RECORDINGS_DIR / filename
    file_size = file_path.stat().st_size if file_path.exists() else 0
    
    recording_info = {
        "filename": filename,
        "timestamp": datetime.now().isoformat(),
        "trigger": trigger,
        "duration": duration,
        "size": file_size,
        "persons": persons,
        "viewed": False
    }
    
    metadata["recordings"].append(recording_info)
    save_metadata(metadata)
    
    logger.info(f"Added recording metadata: {filename}")


@router.get("/api/v1/recordings/list")
async def list_recordings():
    """List all recordings with metadata."""
    metadata = load_metadata()
    
    # Sort by timestamp (newest first)
    recordings = sorted(
        metadata["recordings"],
        key=lambda x: x["timestamp"],
        reverse=True
    )
    
    return {
        "recordings": recordings,
        "total": len(recordings),
        "total_size": sum(r["size"] for r in recordings)
    }


@router.get("/api/v1/recordings/download/{filename}")
async def download_recording(filename: str):
    """Download a specific recording."""
    file_path = RECORDINGS_DIR / filename
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Recording not found")
    
    # Mark as viewed
    metadata = load_metadata()
    for recording in metadata["recordings"]:
        if recording["filename"] == filename:
            recording["viewed"] = True
            break
    save_metadata(metadata)
    
    return FileResponse(
        path=file_path,
        media_type="video/webm",
        filename=filename
    )


@router.delete("/api/v1/recordings/delete/{filename}")
async def delete_recording(filename: str):
    """Delete a specific recording."""
    file_path = RECORDINGS_DIR / filename
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Recording not found")
    
    # Delete file
    file_path.unlink()
    
    # Remove from metadata
    metadata = load_metadata()
    metadata["recordings"] = [
        r for r in metadata["recordings"]
        if r["filename"] != filename
    ]
    save_metadata(metadata)
    
    logger.info(f"Deleted recording: {filename}")
    
    return {"message": "Recording deleted", "filename": filename}


@router.post("/api/v1/recordings/delete-all")
async def delete_all_recordings():
    """Delete all recordings."""
    metadata = load_metadata()
    
    deleted_count = 0
    for recording in metadata["recordings"]:
        file_path = RECORDINGS_DIR / recording["filename"]
        if file_path.exists():
            file_path.unlink()
            deleted_count += 1
    
    # Clear metadata
    save_metadata({"recordings": []})
    
    logger.info(f"Deleted all recordings: {deleted_count} files")
    
    return {"message": "All recordings deleted", "count": deleted_count}


@router.websocket("/ws/recording-upload")
async def recording_upload(websocket: WebSocket):
    """
    WebSocket endpoint for uploading recordings from browser.
    Receives video chunks and saves to server.
    """
    await websocket.accept()
    logger.info("[Recording Upload] Client connected")
    
    try:
        # Receive metadata first
        metadata_msg = await websocket.receive_text()
        metadata = json.loads(metadata_msg)
        
        filename = metadata.get("filename")
        trigger = metadata.get("trigger", "manual")
        persons = metadata.get("persons", [])
        
        logger.info(f"[Recording Upload] Starting upload: {filename}")
        
        # Prepare file path
        file_path = RECORDINGS_DIR / filename
        chunks_received = 0
        total_size = 0
        
        # Receive video chunks
        with open(file_path, 'wb') as f:
            while True:
                try:
                    # Receive chunk
                    chunk = await websocket.receive_bytes()
                    
                    # Check for end marker
                    if chunk == b'END_OF_RECORDING':
                        break
                    
                    # Write chunk
                    f.write(chunk)
                    chunks_received += 1
                    total_size += len(chunk)
                    
                    # Send progress
                    await websocket.send_json({
                        "type": "progress",
                        "chunks": chunks_received,
                        "size": total_size
                    })
                    
                except Exception as e:
                    logger.error(f"[Recording Upload] Error receiving chunk: {e}")
                    break
        
        # Calculate duration (approximate from file size)
        # Rough estimate: 1 MB per 10 seconds
        duration = (total_size / 1024 / 1024) * 10
        
        # Add metadata
        add_recording_metadata(filename, trigger, duration, persons)
        
        # Send mobile notification for auto recordings
        broadcaster = get_mobile_broadcaster()
        if broadcaster and trigger.startswith('auto'):
            try:
                await broadcaster.broadcast_recording_saved(filename, persons, trigger)
            except Exception as e:
                logger.warning(f"Failed to send mobile notification: {e}")
        
        # Send completion
        await websocket.send_json({
            "type": "complete",
            "filename": filename,
            "size": total_size,
            "chunks": chunks_received
        })
        
        logger.info(f"[Recording Upload] Completed: {filename} ({total_size} bytes)")
        
    except WebSocketDisconnect:
        logger.info("[Recording Upload] Client disconnected")
    except Exception as e:
        logger.error(f"[Recording Upload] Error: {e}")
        try:
            await websocket.send_json({
                "type": "error",
                "message": str(e)
            })
        except:
            pass
