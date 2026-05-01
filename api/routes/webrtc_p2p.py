"""
True peer-to-peer WebRTC signaling server.
Clients connect directly to each other, server only facilitates signaling.
Also provides detection endpoint for processing WebRTC video frames.
"""

import json
import logging
import base64
import time
from typing import Dict
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from api.services.cctv_processor import CCTVProcessor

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

# Store connected clients
clients: Dict[str, WebSocket] = {}

# Detection processor
_processor = CCTVProcessor()
_processing = False
_last_detection_time = 0
_detection_interval = 0.5  # Process every 500ms

# Track last notifications to avoid spam
_last_notifications = {}
_notification_cooldown = 10  # 10 seconds between notifications for same person


@router.websocket("/ws/webrtc-signaling")
async def webrtc_signaling(websocket: WebSocket):
    """
    WebRTC signaling server for peer-to-peer connections.
    Relays SDP offers/answers and ICE candidates between peers.
    """
    await websocket.accept()
    
    client_id = None
    
    try:
        while True:
            message = await websocket.receive_text()
            data = json.loads(message)
            
            msg_type = data.get("type")
            
            if msg_type == "register":
                # Register client
                client_id = data.get("id")
                client_type = data.get("clientType")  # "camera" or "monitor"
                clients[client_id] = websocket
                logger.info(f"[WebRTC] Registered {client_type}: {client_id}")
                
                # Notify all clients about available peers
                await broadcast_peers()
            
            elif msg_type in ["offer", "answer", "ice"]:
                # Relay signaling message to target peer
                target_id = data.get("target")
                if target_id and target_id in clients:
                    target_ws = clients[target_id]
                    await target_ws.send_text(json.dumps({
                        "type": msg_type,
                        "from": client_id,
                        "data": data.get("data")
                    }))
                    logger.info(f"[WebRTC] Relayed {msg_type} from {client_id} to {target_id}")
    
    except WebSocketDisconnect:
        logger.info(f"[WebRTC] Client disconnected: {client_id}")
    except Exception as e:
        logger.error(f"[WebRTC] Error: {e}")
    finally:
        if client_id and client_id in clients:
            del clients[client_id]
            await broadcast_peers()


async def broadcast_peers():
    """Broadcast list of available peers to all clients."""
    peer_list = list(clients.keys())
    message = json.dumps({
        "type": "peers",
        "peers": peer_list
    })
    
    disconnected = []
    for client_id, ws in clients.items():
        try:
            await ws.send_text(message)
        except Exception:
            disconnected.append(client_id)
    
    # Clean up disconnected clients
    for client_id in disconnected:
        clients.pop(client_id, None)


@router.websocket("/ws/webrtc-detection")
async def webrtc_detection(websocket: WebSocket, token: str = Query(default="")):
    """
    WebSocket endpoint for receiving video frames and sending back detection results.
    Monitor page sends frames here for face detection and pose estimation.
    """
    await websocket.accept()
    logger.info("[WebRTC Detection] Client connected")
    
    try:
        global _processing, _last_detection_time
        
        while True:
            # Receive frame bytes
            frame_bytes = await websocket.receive_bytes()
            
            current_time = time.time()
            
            # Throttle detection to avoid overload
            if _processing or (current_time - _last_detection_time < _detection_interval):
                continue
            
            _processing = True
            _last_detection_time = current_time
            start = time.time()
            
            try:
                # Process frame
                result = _processor.process(frame_bytes)
                processing_time = (time.time() - start) * 1000
                result["processing_time_ms"] = int(processing_time)
                
                # Temporarily disable mobile notifications to isolate detection issues
                # try:
                #     await _send_detection_notifications(result)
                # except Exception as e:
                #     logger.warning(f"[Mobile Notification] Failed to send notifications: {e}")
                
                logger.info(f"[WebRTC Detection] {len(result.get('faces', []))} faces, {len(result.get('tracked_objects', []))} objects - {processing_time:.1f}ms")
                
                # Send result back
                await websocket.send_text(json.dumps(result))
                
            except Exception as e:
                logger.error(f"[WebRTC Detection] Processing error: {e}")
                await websocket.send_text(json.dumps({
                    "faces": [],
                    "tracked_objects": [],
                    "pose": None,
                    "processing_time_ms": 0
                }))
            finally:
                _processing = False
    
    except WebSocketDisconnect:
        logger.info("[WebRTC Detection] Client disconnected")
    except Exception as e:
        logger.error(f"[WebRTC Detection] Error: {e}")
    finally:
        pass


async def _send_detection_notifications(result: dict):
    """Send mobile notifications for significant detections"""
    try:
        broadcaster = get_mobile_broadcaster()
        if not broadcaster:
            return
        
        current_time = time.time()
        
        # Check for face detections
        faces = result.get('faces', [])
        for face in faces:
            name = face.get('name', 'Unknown')
            confidence = face.get('confidence', 0)
            
            # Only notify for high confidence detections
            if confidence < 0.75:
                continue
                
            # Check cooldown to avoid spam
            last_notified = _last_notifications.get(name, 0)
            if current_time - last_notified < _notification_cooldown:
                continue
                
            # Send notification
            is_registered = name != 'Unknown'
            try:
                await broadcaster.broadcast_person_detected(name, confidence, is_registered)
                _last_notifications[name] = current_time
                logger.info(f"[Mobile Notification] Sent detection alert: {name} ({confidence:.2f})")
            except Exception as e:
                logger.warning(f"[Mobile Notification] Failed to send detection alert: {e}")
        
        # Clean up old notification timestamps
        cutoff_time = current_time - (_notification_cooldown * 2)
        _last_notifications = {k: v for k, v in _last_notifications.items() if v > cutoff_time}
        
    except Exception as e:
        logger.error(f"[Mobile Notification] Error in notification function: {e}")
        # Don't re-raise the exception to avoid breaking detection