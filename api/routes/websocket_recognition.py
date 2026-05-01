"""
WebSocket endpoints for real-time video processing.

/ws/stream          — server app (laptop) pushes JPEG frames in, results broadcast out
/ws/recognition/{client_id} — mobile clients connect here to receive result JSON
"""

import json
import logging
import os
import time
import asyncio
import base64
import cv2
import numpy as np
from collections import deque

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from api.services.cctv_processor import CCTVProcessor
from api.routes import video_stream  # Import video stream module

logger = logging.getLogger(__name__)

router = APIRouter()

# Shared state
latest_result: dict = {}
mobile_clients: dict[str, WebSocket] = {}
active_sources: dict[str, dict] = {}  # Track active camera sources

# Module-level singleton
_processor = CCTVProcessor()


@router.get("/sources")
async def get_active_sources():
    """
    Get list of active camera sources.
    Returns list of connected cameras (laptop, USB, phones).
    """
    import time
    current_time = time.time()
    
    # Clean up stale sources (no frame in last 10 seconds)
    stale_sources = [
        source_id for source_id, source in active_sources.items()
        if current_time - source.get("last_frame", 0) > 10
    ]
    for source_id in stale_sources:
        logger.info(f"Removing stale source: {source_id}")
        del active_sources[source_id]
    
    logger.info(f"Active sources: {active_sources}")
    
    return {
        "sources": list(active_sources.values()),
        "count": len(active_sources)
    }

# Frame dropping state
_processing = False
_last_process_time = 0
_target_fps = 120  # Stream at maximum FPS
_min_frame_interval = 1.0 / _target_fps
_detection_interval = 3.0  # Run detection every 3 seconds
_frame_counter = 0
_last_detection_time = time.monotonic()  # Initialize to current time
_last_detection_result = None  # Cache last detection result


async def _broadcast(result: dict) -> None:
    """Send result JSON to all connected mobile clients, drop dead connections."""
    payload = json.dumps(result)
    logger.info(f"Broadcasting detection data to {len(mobile_clients)} client(s)")
    disconnected = []
    for client_id, ws in mobile_clients.items():
        try:
            await ws.send_text(payload)
        except Exception:
            disconnected.append(client_id)
    for client_id in disconnected:
        mobile_clients.pop(client_id, None)


async def _broadcast_sources_update():
    """Broadcast camera sources update to all connected clients."""
    sources_data = {
        "type": "sources_update",
        "sources": list(active_sources.values()),
        "count": len(active_sources)
    }
    payload = json.dumps(sources_data)
    disconnected = []
    for client_id, ws in mobile_clients.items():
        try:
            await ws.send_text(payload)
        except Exception:
            disconnected.append(client_id)
    for client_id in disconnected:
        mobile_clients.pop(client_id, None)


@router.websocket("/ws/stream")
async def websocket_stream(websocket: WebSocket, token: str = Query(default=""), source_name: str = Query(default="Laptop Camera")):
    """
    Ingest endpoint for the server app (laptop camera).
    Receives JPEG bytes and audio, runs face recognition, stores result, broadcasts to mobile clients.
    """
    expected = os.environ.get("AUTH_TOKEN", "")
    if expected and token != expected:
        await websocket.close(code=4001)
        logger.warning("WebSocket /ws/stream auth failed")
        return

    await websocket.accept()
    
    # Register this source as active
    source_id = f"stream_{id(websocket)}"
    active_sources[source_id] = {
        "id": source_id,
        "name": source_name,
        "type": "laptop",
        "status": "active",
        "last_frame": time.time()
    }
    
    logger.info(f"Camera source '{source_name}' connected to /ws/stream")
    
    # Broadcast sources update to all clients
    await _broadcast_sources_update()

    try:
        global _frame_counter, _last_detection_result
        
        while True:
            frame_bytes = await websocket.receive_bytes()
            if not frame_bytes:
                continue

            # Check if this is audio data
            if frame_bytes.startswith(b'AUDIO:'):
                # Extract audio data and broadcast to clients
                audio_data = frame_bytes[6:]  # Remove 'AUDIO:' prefix
                audio_b64 = base64.b64encode(audio_data).decode('utf-8')
                
                # Broadcast audio to all clients
                audio_msg = json.dumps({
                    "type": "audio",
                    "audio": audio_b64,
                    "sample_rate": 16000,
                    "channels": 1
                })
                disconnected = []
                for client_id, ws in mobile_clients.items():
                    try:
                        await ws.send_text(audio_msg)
                    except Exception:
                        disconnected.append(client_id)
                for client_id in disconnected:
                    mobile_clients.pop(client_id, None)
                continue

            current_time = time.monotonic()
            _frame_counter += 1
            
            # Update last frame time for this source
            active_sources[source_id]["last_frame"] = time.time()
            
            # ALWAYS broadcast frames to clients for smooth video
            frame_b64 = base64.b64encode(frame_bytes).decode('utf-8')
            
            # Store latest frame for WebSocket streaming
            video_stream.set_latest_frame(frame_b64)
            
            # STREAM MODE: Only process every 3 seconds for detection (to reduce lag)
            global _processing, _last_process_time, _min_frame_interval, _detection_interval, _last_detection_time
            
            # Run detection every 3 seconds based on actual time
            should_detect = (current_time - _last_detection_time >= _detection_interval)
            
            if should_detect and not _processing:
                # Run detection on this frame
                _processing = True
                _last_process_time = current_time
                _last_detection_time = current_time  # Update last detection time
                start = time.monotonic()

                try:
                    result = _processor.process(frame_bytes)
                    processing_time = (time.monotonic() - start) * 1000
                    result["processing_time_ms"] = int(processing_time)
                    
                    print(f"[ws/stream] Detection: {len(result.get('tracked_objects', []))} objects, {len(result.get('faces', []))} faces - {processing_time:.1f}ms")
                    
                    # Cache the detection result
                    _last_detection_result = {
                        "tracked_objects": result.get("tracked_objects", []),
                        "faces": result.get("faces", []),
                        "pose": result.get("pose"),
                        "processing_time_ms": int(processing_time),
                        "frame_count": result.get("frame_count", 0)
                    }

                except Exception as e:
                    logger.error(f"CCTV processing error: {e}")
                    _last_detection_result = {
                        "tracked_objects": [],
                        "faces": [], 
                        "pose": None, 
                        "processing_time_ms": 0,
                        "frame_count": 0
                    }
                finally:
                    _processing = False
            
            # ALWAYS broadcast current frame with latest detection results (for smooth video)
            if _last_detection_result:
                detection_data = {
                    "tracked_objects": _last_detection_result.get("tracked_objects", []),
                    "faces": _last_detection_result.get("faces", []),
                    "pose": _last_detection_result.get("pose"),
                    "processing_time_ms": _last_detection_result.get("processing_time_ms", 0),
                    "frame_count": _frame_counter,
                    "frame": frame_b64  # Include current video frame
                }
                await _broadcast(detection_data)

    except WebSocketDisconnect:
        logger.info(f"Camera source '{source_name}' disconnected from /ws/stream")
    except Exception as e:
        logger.error(f"/ws/stream error: {e}")
    finally:
        # Remove source from active list
        if source_id in active_sources:
            del active_sources[source_id]
            # Broadcast sources update
            await _broadcast_sources_update()


@router.websocket("/ws/recognition/{client_id}")
async def websocket_recognition(
    websocket: WebSocket,
    client_id: str,
    token: str = Query(default=""),
    source_name: str = Query(default="Phone"),
    is_streaming: bool = Query(default=False),
):
    """
    Relay endpoint for mobile clients.
    Clients connect here and receive result JSON pushed by /ws/stream.
    If is_streaming=true, register as an active camera source.
    """
    logger.info(f"WebSocket connection attempt - client_id={client_id}, source_name={source_name}, is_streaming={is_streaming}")
    
    expected = os.environ.get("AUTH_TOKEN", "")
    if expected and token != expected:
        await websocket.close(code=4001)
        logger.warning(f"WebSocket auth failed for client {client_id}")
        return

    await websocket.accept()
    mobile_clients[client_id] = websocket
    
    # Register as active source if streaming
    source_id = None
    if is_streaming:
        source_id = f"phone_{client_id}"
        active_sources[source_id] = {
            "id": source_id,
            "name": source_name,
            "type": "phone",
            "status": "active",
            "last_frame": time.time()
        }
        logger.info(f"Phone camera '{source_name}' registered as active source with id={source_id}")
    else:
        logger.info(f"Mobile client {client_id} connected as receiver (not streaming)")
    
    logger.info(f"Active sources: {list(active_sources.keys())}")

    try:
        # If streaming, receive frames and process them
        if is_streaming:
            global _processing, _last_process_time, _min_frame_interval
            while True:
                frame_bytes = await websocket.receive_bytes()
                if not frame_bytes:
                    continue

                current_time = time.monotonic()
                
                # Frame dropping logic
                if _processing or (current_time - _last_process_time < _min_frame_interval):
                    continue

                _processing = True
                _last_process_time = current_time
                start = time.monotonic()

                # Update last frame time for this source
                if source_id:
                    active_sources[source_id]["last_frame"] = time.time()

                try:
                    result = _processor.process(frame_bytes)
                    processing_time = (time.monotonic() - start) * 1000
                    result["processing_time_ms"] = int(processing_time)
                    
                    print(f"[phone/{client_id}] {len(result.get('tracked_objects', []))} tracked object(s), {len(result.get('faces', []))} face(s) detected - {processing_time:.1f}ms")

                except Exception as e:
                    logger.error(f"Phone processing error: {e}")
                    result = {
                        "tracked_objects": [],
                        "faces": [], 
                        "pose": None, 
                        "processing_time_ms": 0,
                        "frame_b64": "",
                        "frame_count": 0
                    }
                finally:
                    _processing = False

                # Include the frame as base64
                if "frame_b64" not in result or not result["frame_b64"]:
                    result["frame_b64"] = base64.b64encode(frame_bytes).decode()

                global latest_result
                latest_result = result

                await _broadcast(result)
        else:
            # Keep connection alive; results are pushed by /ws/stream broadcast.
            # Just wait for disconnect without trying to receive data
            try:
                while True:
                    # Keep connection open, wait for disconnect
                    await asyncio.sleep(1)
            except asyncio.CancelledError:
                pass
                
    except WebSocketDisconnect:
        logger.info(f"Mobile client {client_id} disconnected")
    except Exception as e:
        logger.error(f"/ws/recognition/{client_id} error: {e}")
    finally:
        mobile_clients.pop(client_id, None)
        # Remove phone source if it was registered
        if source_id and source_id in active_sources:
            del active_sources[source_id]
