"""
System Verification Script
Checks if all components are ready to run.
"""

import os
import sys

def check_file(path, description):
    """Check if a file exists."""
    exists = os.path.exists(path)
    status = "[OK]" if exists else "[FAIL]"
    print(f"{status} {description}: {path}")
    return exists

def check_import(module_name, description):
    """Check if a module can be imported."""
    try:
        __import__(module_name)
        print(f"[OK] {description}: {module_name}")
        return True
    except Exception as e:
        print(f"[FAIL] {description}: {module_name} - {e}")
        return False

def main():
    print("\n" + "=" * 70)
    print("  GUARDIANEYE SYSTEM VERIFICATION")
    print("=" * 70 + "\n")
    
    all_ok = True
    
    # Check critical files
    print("Checking critical files...")
    all_ok &= check_file("api/main.py", "API main file")
    all_ok &= check_file("api/services/cctv_processor.py", "CCTV processor")
    all_ok &= check_file("api/routes/webrtc_p2p.py", "WebRTC routes")
    all_ok &= check_file("web/index.html", "Camera page")
    all_ok &= check_file("web/monitor.html", "Monitor page")
    all_ok &= check_file("components/WebRTCMonitorView.tsx", "Mobile monitor")
    all_ok &= check_file("start-all.bat", "Startup script")
    all_ok &= check_file("start_http_server.py", "HTTP server")
    
    print()
    
    # Check YOLO model files
    print("Checking YOLO model files...")
    all_ok &= check_file("api/yolov3-tiny.weights", "YOLO weights")
    all_ok &= check_file("api/yolov3-tiny.cfg", "YOLO config")
    
    print()
    
    # Check Python imports
    print("Checking Python dependencies...")
    all_ok &= check_import("fastapi", "FastAPI")
    all_ok &= check_import("cv2", "OpenCV")
    all_ok &= check_import("numpy", "NumPy")
    all_ok &= check_import("scipy", "SciPy")
    all_ok &= check_import("mediapipe", "MediaPipe")
    
    print()
    
    # Try to initialize CCTVProcessor
    print("Testing CCTVProcessor initialization...")
    try:
        from api.services.cctv_processor import CCTVProcessor
        processor = CCTVProcessor()
        print("[OK] CCTVProcessor initialized successfully")
        
        # Check if YOLO loaded
        if processor.net is not None:
            print("[OK] YOLO model loaded successfully")
        else:
            print("[WARN] YOLO model not loaded (detection may be limited)")
            all_ok = False
    except Exception as e:
        print(f"[FAIL] CCTVProcessor initialization failed: {e}")
        all_ok = False
    
    print()
    print("=" * 70)
    
    if all_ok:
        print("  ✅ ALL CHECKS PASSED - SYSTEM READY!")
        print("=" * 70)
        print("\n  To start the system, run:")
        print("    start-all.bat")
        print("\n  Access URLs:")
        print("    Browser Camera:  https://192.168.1.9:8000/web/")
        print("    Browser Monitor: https://192.168.1.9:8000/web/monitor.html")
        print("    Mobile Monitor:  http://192.168.1.9:8888/monitor.html")
        print()
        return 0
    else:
        print("  ⚠️ SOME CHECKS FAILED - PLEASE FIX ISSUES ABOVE")
        print("=" * 70)
        print()
        return 1

if __name__ == "__main__":
    sys.exit(main())
