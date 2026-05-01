"""
WebRTC streaming endpoint for low-latency video + audio.
Camera app connects and streams via WebRTC for smooth playback.
"""

import asyncio
import json
import logging
import os
import base64
from typing import Dict, Set

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from aiortc import RTCPeerConnection, RTCSessionDescription, VideoStreamTrack, AudioStreamTrack, MediaStreamTrack
from aiortc.contrib.media import MediaBlackhole, MediaRecorder
from av import VideoFrame, AudioFrame
import numpy as np
import cv2
import fractions

logger = logging.getLogger(__name__)

router = APIRouter()

# Track active peer connections
peer_connections: Set[RTCPeerConnection] = set()
active_streams: Dict[str, dict] = {}

# Shared video/audio tracks for broadcasting
current_video_track = None
current_audio_track = None


class BroadcastVideoTrack(VideoStreamTrack):
    """
    Video track that broadcasts frames to all connected peers.
    """
    kind = "video"
    
    def __init__(self):
        super().__init__()
        self.frame_queue = asyncio.Queue(maxsize=30)
        self._timestamp = 0
        self._start = None
    
    async def recv(self):
        """Get next video frame."""
        try:
            frame = await asyncio.wait_for(self.frame_queue.get(), timeout=1.0)
            
            # Set timestamp
            pts, time_base = await self.next_timestamp()
            frame.pts = pts
            frame.time_base = time_base
            
            return frame
        except asyncio.TimeoutError:
            # Return black frame if no data
            frame = VideoFrame(width=640, height=480)
            pts, time_base = await self.next_timestamp()
            frame.pts = pts
            frame.time_base = time_base
            return frame
    
    async def add_frame(self, frame_bytes: bytes):
        """Add a new frame to broadcast."""
        try:
            # Decode JPEG to numpy array
            nparr = np.frombuffer(frame_bytes, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if img is None:
                return
            
            # Convert BGR to RGB
            img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            
            # Create VideoFrame
            video_frame = VideoFrame.from_ndarray(img_rgb, format="rgb24")
            
            # Add to queue (drop old frames if full)
            if self.frame_queue.full():
                try:
                    self.frame_queue.get_nowait()
                except:
                    pass
            
            await self.frame_queue.put(video_frame)
            
        except Exception as e:
            logger.error(f"Error adding video frame: {e}")


class BroadcastAudioTrack(AudioStreamTrack):
    """
    Audio track that broadcasts audio to all connected peers.
    """
    kind = "audio"
    
    def __init__(self):
        super().__init__()
        self.audio_queue = asyncio.Queue(maxsize=50)
        self._timestamp = 0
        self._start = None
    
    async def recv(self):
        """Get next audio frame."""
        try:
            frame = await asyncio.wait_for(self.audio_queue.get(), timeout=1.0)
            
            # Set timestamp
            pts, time_base = await self.next_timestamp()
            frame.pts = pts
            frame.time_base = time_base
            
            return frame
        except asyncio.TimeoutError:
            # Return silent frame if no data
            frame = AudioFrame(format='s16', layout='mono', samples=1024)
            for p in frame.planes:
                p.update(bytes(p.buffer_size))
            pts, time_base = await self.next_timestamp()
            frame.pts = pts
            frame.time_base = time_base
            return frame
    
    async def add_audio(self, audio_bytes: bytes):
        """Add audio data to broadcast."""
        try:
            # Convert bytes to numpy array (int16 PCM)
            audio_data = np.frombuffer(audio_bytes, dtype=np.int16)
            
            # Create AudioFrame
            audio_frame = AudioFrame(format='s16', layout='mono', samples=len(audio_data))
            audio_frame.sample_rate = 16000
            
            # Copy audio data
            for p in audio_frame.planes:
                p.update(audio_bytes)
            
            # Add to queue (drop old frames if full)
            if self.audio_queue.full():
                try:
                    self.audio_queue.get_nowait()
                except:
                    pass
            
            await self.audio_queue.put(audio_frame)
            
        except Exception as e:
            logger.error(f"Error adding audio frame: {e}")


@router.websocket("/ws/webrtc/camera")
async def webrtc_camera_stream(
    websocket: WebSocket,
    token: str = Query(default=""),
    source_name: str = Query(default="Laptop Camera")
):
    """
    WebRTC signaling endpoint for camera app.
    Camera sends video/audio frames, we broadcast via WebRTC.
    """
    expected = os.environ.get("AUTH_TOKEN", "")
    if expected and token != expected:
        await websocket.close(code=4001)
        logger.warning("WebRTC camera auth failed")
        return
    
    await websocket.accept()
    logger.info(f"WebRTC camera '{source_name}' connected")
    
    global current_video_track, current_audio_track
    
    # Create broadcast tracks if they don't exist
    if current_video_track is None:
        current_video_track = BroadcastVideoTrack()
        logger.info("Created video broadcast track")
    
    if current_audio_track is None:
        current_audio_track = BroadcastAudioTrack()
        logger.info("Created audio broadcast track")
    
    try:
        frame_count = 0
        audio_count = 0
        
        while True:
            # Receive video or audio data
            data = await websocket.receive_bytes()
            
            if data.startswith(b'AUDIO:'):
                # Audio data
                audio_bytes = data[6:]
                await current_audio_track.add_audio(audio_bytes)
                audio_count += 1
                
                if audio_count % 100 == 0:
                    logger.info(f"Received {audio_count} audio chunks")
            else:
                # Video frame (JPEG)
                await current_video_track.add_frame(data)
                frame_count += 1
                
                if frame_count % 100 == 0:
                    logger.info(f"Received {frame_count} video frames")
    
    except WebSocketDisconnect:
        logger.info(f"WebRTC camera '{source_name}' disconnected")
    except Exception as e:
        logger.error(f"WebRTC camera error: {e}")
    finally:
        # Keep tracks alive for other connections
        pass


@router.websocket("/ws/webrtc/monitor")
async def webrtc_monitor_stream(
    websocket: WebSocket,
    token: str = Query(default="")
):
    """
    WebRTC signaling endpoint for monitor clients.
    Handles WebRTC offer/answer exchange.
    """
    expected = os.environ.get("AUTH_TOKEN", "")
    if expected and token != expected:
        await websocket.close(code=4001)
        logger.warning("WebRTC monitor auth failed")
        return
    
    await websocket.accept()
    logger.info("WebRTC monitor connected")
    
    pc = RTCPeerConnection()
    peer_connections.add(pc)
    
    @pc.on("connectionstatechange")
    async def on_connectionstatechange():
        logger.info(f"Connection state: {pc.connectionState}")
        if pc.connectionState == "failed" or pc.connectionState == "closed":
            await pc.close()
            peer_connections.discard(pc)
    
    try:
        # Add video and audio tracks
        if current_video_track:
            pc.addTrack(current_video_track)
            logger.info("Added video track to peer connection")
        
        if current_audio_track:
            pc.addTrack(current_audio_track)
            logger.info("Added audio track to peer connection")
        
        # Wait for offer from client
        while True:
            message = await websocket.receive_text()
            data = json.loads(message)
            
            if data["type"] == "offer":
                # Set remote description (offer)
                offer = RTCSessionDescription(sdp=data["sdp"], type=data["type"])
                await pc.setRemoteDescription(offer)
                logger.info("Set remote description (offer)")
                
                # Create answer
                answer = await pc.createAnswer()
                await pc.setLocalDescription(answer)
                logger.info("Created answer")
                
                # Send answer back
                await websocket.send_text(json.dumps({
                    "type": pc.localDescription.type,
                    "sdp": pc.localDescription.sdp
                }))
                logger.info("Sent answer to client")
            
            elif data["type"] == "ice":
                # Handle ICE candidate
                if data.get("candidate"):
                    await pc.addIceCandidate(data["candidate"])
    
    except WebSocketDisconnect:
        logger.info("WebRTC monitor disconnected")
    except Exception as e:
        logger.error(f"WebRTC monitor error: {e}")
    finally:
        await pc.close()
        peer_connections.discard(pc)


@router.on_event("shutdown")
async def on_shutdown():
    """Close all peer connections on shutdown."""
    coros = [pc.close() for pc in peer_connections]
    await asyncio.gather(*coros)
    peer_connections.clear()
