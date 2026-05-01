"""
Download YOLOv3-tiny model files for object detection.
Run this once to set up the CCTV object classification feature.
"""

import urllib.request
import os

def download_file(url, filename):
    """Download a file with progress indication."""
    print(f"Downloading {filename}...")
    try:
        urllib.request.urlretrieve(url, filename)
        print(f"✓ Downloaded {filename}")
        return True
    except Exception as e:
        print(f"✗ Failed to download {filename}: {e}")
        return False

def main():
    # YOLOv3-tiny model files (smaller and faster than full YOLO)
    files = {
        "yolov3-tiny.weights": "https://pjreddie.com/media/files/yolov3-tiny.weights",
        "yolov3-tiny.cfg": "https://raw.githubusercontent.com/pjreddie/darknet/master/cfg/yolov3-tiny.cfg"
    }
    
    print("=" * 60)
    print("YOLO Model Downloader for CCTV Object Classification")
    print("=" * 60)
    print()
    
    for filename, url in files.items():
        if os.path.exists(filename):
            print(f"✓ {filename} already exists, skipping...")
            continue
        
        if not download_file(url, filename):
            print(f"\nFailed to download {filename}")
            print("You can manually download from:")
            print(f"  {url}")
            return False
    
    print()
    print("=" * 60)
    print("✓ All model files downloaded successfully!")
    print("=" * 60)
    print()
    print("The CCTV system will now classify objects as:")
    print("  👤 Human (person)")
    print("  🐾 Animal (cat, dog, bird, etc.)")
    print("  📦 Object (car, bicycle, etc.)")
    print()
    print("And detect activities like:")
    print("  - walking, running, standing (for humans)")
    print("  - moving, stationary (for animals)")
    print("  - driving, parked (for vehicles)")
    print()
    return True

if __name__ == "__main__":
    main()
