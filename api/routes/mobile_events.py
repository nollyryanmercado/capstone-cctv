"""
Mobile Events WebSocket Endpoint

Sends real-time events to mobile clients for notifications:
- Recording saved events
- Person detection events  
- System alerts
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, HTTPException
from typing import Dict, Set, Optional
import json
import asyncio
import logging
import os
from datetime import datetime

logger = logging.getLogger(__name__)

router = APIRouter()

# Get auth token from environment
AUTH_TOKEN = os.environ.get("AUTH_TOKEN", "your-secret-token")

def verify_websocket_token(token: str) -> bool:
    """Verify WebSocket authentication token"""
    return token == AUTH_TOKEN

# Store connected mobile clients
mobile_clients: Dict[str, WebSocket] = {}

class MobileEventBroadcaster:
    """Manages broadcasting events to mobile clients"""
    
    @staticmethod
    async def broadcast_recording_saved(filename: str, persons: list = None, trigger: str = "auto"):
        """Broadcast recording saved event to all mobile clients"""
        event = {
            "type": "recording_saved",
            "data": {
                "filename": filename,
                "persons": persons or [],
                "trigger": trigger,
                "timestamp": datetime.now().isoformat()
            },
            "timestamp": int(datetime.now().timestamp() * 1000)
        }
        
        await MobileEventBroadcaster._broadcast_to_all(event)
        logger.info(f"Broadcasted recording event: {filename}")
    
    @staticmethod
    async def broadcast_person_detected(name: str, confidence: float, is_registered: bool):
        """Broadcast person detection event to all mobile clients"""
        event = {
            "type": "person_detected", 
            "data": {
                "name": name,
                "confidence": confidence,
                "isRegistered": is_registered,
                "timestamp": datetime.now().isoformat()
            },
            "timestamp": int(datetime.now().timestamp() * 1000)
        }
        
        await MobileEventBroadcaster._broadcast_to_all(event)
        logger.info(f"Broadcasted detection event: {name} ({confidence:.2f})")
    
    @staticmethod
    async def broadcast_system_alert(title: str, message: str):
        """Broadcast system alert to all mobile clients"""
        event = {
            "type": "system_alert",
            "data": {
                "title": title,
                "message": message,
                "timestamp": datetime.now().isoformat()
            },
            "timestamp": int(datetime.now().timestamp() * 1000)
        }
        
        await MobileEventBroadcaster._broadcast_to_all(event)
        logger.info(f"Broadcasted system alert: {title}")
    
    @staticmethod
    async def _broadcast_to_all(event: dict):
        """Send event to all connected mobile clients"""
        if not mobile_clients:
            return
            
        message = json.dumps(event)
        disconnected_clients = []
        
        for client_id, websocket in mobile_clients.items():
            try:
                await websocket.send_text(message)
            except Exception as e:
                logger.warning(f"Failed to send to client {client_id}: {e}")
                disconnected_clients.append(client_id)
        
        # Remove disconnected clients
        for client_id in disconnected_clients:
            mobile_clients.pop(client_id, None)
            logger.info(f"Removed disconnected client: {client_id}")

# Export broadcaster for use in other modules
mobile_broadcaster = MobileEventBroadcaster()

@router.websocket("/ws/mobile-events")
async def mobile_events_websocket(
    websocket: WebSocket,
    token: str = Query(..., description="Authentication token")
):
    """WebSocket endpoint for mobile event notifications"""
    
    # Verify authentication
    if not verify_websocket_token(token):
        logger.warning(f"Mobile events auth failed: invalid token")
        await websocket.close(code=1008, reason="Authentication failed")
        return
    
    await websocket.accept()
    
    # Generate client ID
    client_id = f"mobile_{len(mobile_clients)}_{int(datetime.now().timestamp())}"
    mobile_clients[client_id] = websocket
    
    logger.info(f"Mobile client connected: {client_id}")
    
    try:
        # Send welcome message
        welcome = {
            "type": "connected",
            "data": {
                "clientId": client_id,
                "message": "Mobile event stream connected",
                "timestamp": datetime.now().isoformat()
            },
            "timestamp": int(datetime.now().timestamp() * 1000)
        }
        await websocket.send_text(json.dumps(welcome))
        
        # Keep connection alive and handle incoming messages
        while True:
            try:
                # Wait for messages from client (registration, ping, etc.)
                data = await websocket.receive_text()
                message = json.loads(data)
                
                if message.get("type") == "register":
                    logger.info(f"Client {client_id} registered: {message.get('deviceInfo', {})}")
                elif message.get("type") == "ping":
                    # Respond to ping
                    pong = {
                        "type": "pong",
                        "timestamp": int(datetime.now().timestamp() * 1000)
                    }
                    await websocket.send_text(json.dumps(pong))
                
            except WebSocketDisconnect:
                break
            except Exception as e:
                logger.error(f"Error handling message from {client_id}: {e}")
                break
                
    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.error(f"Mobile events WebSocket error: {e}")
    finally:
        # Clean up
        mobile_clients.pop(client_id, None)
        logger.info(f"Mobile client disconnected: {client_id}")

@router.get("/mobile-events/status")
async def get_mobile_events_status():
    """Get status of mobile event broadcasting"""
    return {
        "connected_clients": len(mobile_clients),
        "client_ids": list(mobile_clients.keys()),
        "status": "active" if mobile_clients else "no_clients"
    }