"""
Initialize recordings directory and metadata file.
Run this before starting the system.
"""

import json
from pathlib import Path

# Create recordings directory
RECORDINGS_DIR = Path("recordings")
RECORDINGS_DIR.mkdir(exist_ok=True)
print(f"[OK] Created/verified recordings directory: {RECORDINGS_DIR}")

# Create metadata file
METADATA_FILE = RECORDINGS_DIR / "metadata.json"
if not METADATA_FILE.exists():
    metadata = {"recordings": []}
    with open(METADATA_FILE, 'w') as f:
        json.dump(metadata, f, indent=2)
    print(f"[OK] Created metadata file: {METADATA_FILE}")
else:
    print(f"[OK] Metadata file already exists: {METADATA_FILE}")

# Verify metadata is valid JSON
try:
    with open(METADATA_FILE, 'r') as f:
        data = json.load(f)
    print(f"[OK] Metadata is valid JSON with {len(data.get('recordings', []))} recordings")
except Exception as e:
    print(f"[ERROR] Metadata file is corrupted: {e}")
    print("[FIX] Creating new metadata file...")
    metadata = {"recordings": []}
    with open(METADATA_FILE, 'w') as f:
        json.dump(metadata, f, indent=2)
    print("[OK] New metadata file created")

print("\n✅ Recordings system initialized successfully!")
print("\nYou can now start the API server.")
