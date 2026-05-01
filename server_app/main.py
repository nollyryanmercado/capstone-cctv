"""
server_app/main.py — Multi-source camera streamer for facial recognition system.

Captures frames from laptop camera, USB camera, or phone camera and streams to API via WebSocket.
Supports audio streaming.
Usage: python server_app/main.py
"""

import asyncio
import os
import time
import sys
import threading
import queue

import cv2
import websockets

# Try to import pyaudio (optional - for audio support)
try:
    import pyaudio
    AUDIO_AVAILABLE = True
except ImportError:
    AUDIO_AVAILABLE = False
    print("WARNING: PyAudio not installed - audio streaming disabled")
    print("  Video streaming will work normally")
    print("  To enable audio: pip install PyAudio")


API_HOST = os.environ.get("API_HOST", "localhost:8080")
AUTH_TOKEN = os.environ.get("AUTH_TOKEN", "your-secret-token")


def list_cameras(max_index: int = 10) -> dict:
    """
    Probe VideoCapture indices and return available cameras with details.
    Returns dict: {index: camera_info}
    """
    available = {}
    print("Scanning for cameras...")
    
    for i in range(max_index):
        cap = cv2.VideoCapture(i)
        if cap.isOpened():
            # Try to get camera properties
            width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            fps = int(cap.get(cv2.CAP_PROP_FPS))
            
            # Try to get actual camera name/model
            camera_name = get_camera_name(i)
            
            available[i] = {
                "type": camera_name,
                "resolution": f"{width}x{height}",
                "fps": fps if fps > 0 else "Unknown"
            }
            cap.release()
    
    return available


def get_camera_name(index: int) -> str:
    """
    Get the actual camera device name.
    Uses platform-specific methods to retrieve real device names.
    """
    import platform
    system = platform.system()
    
    try:
        if system == "Windows":
            # Windows: Use WMI to get camera names
            import subprocess
            result = subprocess.run(
                ['powershell', '-Command', 
                 'Get-PnpDevice -Class Camera | Select-Object -ExpandProperty FriendlyName'],
                capture_output=True,
                text=True,
                timeout=5
            )
            if result.returncode == 0:
                cameras = [line.strip() for line in result.stdout.strip().split('\n') if line.strip()]
                if index < len(cameras):
                    return cameras[index]
        
        elif system == "Linux":
            # Linux: Read from /sys/class/video4linux
            device_path = f"/sys/class/video4linux/video{index}/name"
            try:
                with open(device_path, 'r') as f:
                    return f.read().strip()
            except:
                pass
        
        elif system == "Darwin":  # macOS
            # macOS: Use system_profiler
            import subprocess
            result = subprocess.run(
                ['system_profiler', 'SPCameraDataType'],
                capture_output=True,
                text=True,
                timeout=5
            )
            if result.returncode == 0:
                # Parse camera names from output
                lines = result.stdout.split('\n')
                camera_names = []
                for line in lines:
                    if 'Model ID' in line or ':' in line:
                        parts = line.split(':')
                        if len(parts) > 1:
                            name = parts[1].strip()
                            if name and name not in camera_names:
                                camera_names.append(name)
                if index < len(camera_names):
                    return camera_names[index]
    
    except Exception as e:
        print(f"Could not get camera name: {e}")
    
    # Fallback to generic names
    if index == 0:
        return "Built-in Camera"
    else:
        return f"USB Camera {index}"


def print_camera_menu(cameras: dict) -> None:
    """Print available cameras in a nice menu format."""
    print("\n" + "=" * 60)
    print("  AVAILABLE CAMERA SOURCES")
    print("=" * 60)
    
    for idx, info in cameras.items():
        print(f"  [{idx}] {info['type']}")
        print(f"      Resolution: {info['resolution']}, FPS: {info['fps']}")
    
    print("\n  [P] Use Phone Camera (via mobile app)")
    print("=" * 60)


def select_camera_source(available: dict) -> tuple:
    """
    Prompt user to select camera source.
    Returns: (source_type, camera_index)
    where source_type is 'local' or 'phone'
    """
    print_camera_menu(available)
    
    while True:
        raw = input("\nSelect camera source [0-9 or P for phone]: ").strip().upper()
        
        if raw == 'P':
            return ('phone', None)
        
        try:
            choice = int(raw)
            if choice in available:
                return ('local', choice)
            print(f"Please enter one of: {list(available.keys())} or P")
        except ValueError:
            if raw == 'P':
                return ('phone', None)
            print("Enter a number (0-9) or P for phone.")


async def stream_local_camera(camera_index: int, camera_name: str = None) -> None:
    """Stream from local laptop/USB camera to API WebSocket (for WebRTC broadcasting)."""
    # Use provided camera name or get it
    if camera_name is None:
        camera_name = get_camera_name(camera_index)
    
    # URL encode the camera name for the query parameter
    from urllib.parse import quote
    encoded_name = quote(camera_name)
    url = f"ws://{API_HOST}/api/v1/ws/webrtc/camera?token={AUTH_TOKEN}&source_name={encoded_name}"
    cap = cv2.VideoCapture(camera_index)
    
    if not cap.isOpened():
        print(f"Failed to open camera {camera_index}")
        return

    # Set camera properties for maximum performance
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
    cap.set(cv2.CAP_PROP_FPS, 30)
    cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
    cap.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*'MJPG'))
    
    actual_width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    actual_height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    # Initialize audio (only if PyAudio is available)
    audio = None
    audio_stream = None
    audio_enabled = False
    
    if AUDIO_AVAILABLE:
        try:
            audio = pyaudio.PyAudio()
            # Try to open audio stream
            audio_stream = audio.open(
                format=pyaudio.paInt16,
                channels=1,
                rate=16000,
                input=True,
                frames_per_buffer=1024
            )
            audio_stream.start_stream()
            audio_enabled = True
            print("OK: Audio capture enabled")
        except Exception as e:
            print(f"WARNING: Audio capture disabled: {e}")
            audio_enabled = False
    else:
        print("WARNING: Audio not available (PyAudio not installed)")
        print("  Video streaming will work normally")
    
    print(f"\n{'=' * 60}")
    print(f"  STREAMING VIA WEBRTC")
    print(f"{'=' * 60}")
    print(f"  Camera: {camera_name}")
    print(f"  Camera Index: {camera_index}")
    print(f"  Resolution: {actual_width}x{actual_height}")
    print(f"  Target FPS: 30")
    print(f"  Audio: {'Enabled' if audio_enabled else 'Disabled'}")
    print(f"  WebSocket: {url}")
    print(f"{'=' * 60}")
    print("\nPress Ctrl+C to stop...\n")
    
    frame_count = 0
    audio_chunk_count = 0

    try:
        async with websockets.connect(url) as ws:
            while True:
                ret, frame = cap.read()
                if not ret:
                    print("Camera read failed, stopping.")
                    break

                # Encode as JPEG
                _, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
                
                # Send video frame
                await ws.send(buf.tobytes())
                
                # Send audio chunk if available
                if audio_enabled and audio_stream:
                    try:
                        audio_data = audio_stream.read(1024, exception_on_overflow=False)
                        if audio_data:
                            # Send audio as separate message with marker
                            audio_msg = b'AUDIO:' + audio_data
                            await ws.send(audio_msg)
                            audio_chunk_count += 1
                    except Exception as e:
                        # Ignore audio read errors
                        pass
                
                frame_count += 1
                if frame_count % 200 == 0:
                    print(f"Streamed {frame_count} frames, {audio_chunk_count} audio chunks...")
                
                # Small delay to maintain ~30 FPS
                await asyncio.sleep(0.033)

    except KeyboardInterrupt:
        print("\nStopped by user.")
    except Exception as e:
        print(f"\nError: {e}")
    finally:
        cap.release()
        if audio_stream:
            audio_stream.stop_stream()
            audio_stream.close()
        if audio:
            audio.terminate()
        print(f"Total frames streamed: {frame_count}")
        print(f"Total audio chunks: {audio_chunk_count}")


def setup_phone_camera() -> None:
    """Provide instructions for using phone camera."""
    print("\n" + "=" * 60)
    print("  PHONE CAMERA SETUP")
    print("=" * 60)
    print("\nTo use your phone camera:")
    print()
    print("1. Make sure your phone and computer are on the same network")
    print()
    print("2. Start the mobile app on your phone:")
    print("   - The Expo Dev Server should already be running")
    print("   - Scan the QR code with Expo Go app")
    print()
    print("3. The phone camera will automatically stream to the API")
    print("   - Camera feed is processed in real-time")
    print("   - Results displayed on phone screen")
    print()
    print("4. View the monitor on your computer:")
    try:
        import socket
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        print(f"   Computer: https://localhost:8000/web/monitor.html")
        print(f"   Network:  https://{ip}:8000/web/monitor.html")
    except:
        print(f"   https://localhost:8000/web/monitor.html")
    print()
    print("=" * 60)
    print("\n✓ Phone camera mode ready!")
    print()
    print("What you'll see:")
    print("  • Phone: Live camera with tracking overlays")
    print("  • Computer Monitor: Same view with all tracking data")
    print("  • Both update in real-time simultaneously")
    print()
    print("=" * 60)
    print("\nThis camera streamer is not needed for phone camera.")
    print("You can close this window and open the web monitor.")
    print("=" * 60)


def main() -> None:
    print("\n" + "=" * 60)
    print("  CCTV CAMERA STREAMER")
    print("=" * 60)
    
    # List available local cameras
    available = list_cameras()
    
    if not available:
        print("\nNo local cameras found.")
        print("You can use phone camera via the mobile app instead.")
        print("\nTo use phone camera:")
        print("1. Make sure mobile app is running (Expo)")
        print("2. Open web monitor and select 'Phone Camera'")
        print("3. This streamer is not needed for phone camera")
        input("\nPress Enter to exit...")
        return
    
    # Let user select camera
    source_type, camera_index = select_camera_source(available)
    
    if source_type == 'phone':
        setup_phone_camera()
        input("\nPress Enter to exit...")
        return
    
    # Get camera info
    camera_info = available[camera_index]
    
    print(f"\n{'=' * 60}")
    print(f"  Starting stream in 2 seconds...")
    print("=" * 60)
    
    import time
    time.sleep(2)
    
    asyncio.run(stream_local_camera(camera_index, camera_info['type']))


if __name__ == "__main__":
    main()
