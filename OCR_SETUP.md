# OCR Enhancement Setup

## What's New

The system now includes **OCR (Optical Character Recognition)** capabilities:
- ✅ Detect and extract text from camera feed
- ✅ Identify document regions
- ✅ Extract text with bounding boxes
- ✅ JSON output with confidence scores
- ✅ Works alongside person/face detection

## Installation

### Step 1: Install Python Package
```bash
pip install pytesseract
```

### Step 2: Install Tesseract OCR Engine

**Windows:**
1. Download installer: https://github.com/UB-Mannheim/tesseract/wiki
2. Run installer (default location: `C:\Program Files\Tesseract-OCR\`)
3. Add to PATH or set in code:
   ```python
   pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
   ```

**Mac:**
```bash
brew install tesseract
```

**Linux:**
```bash
sudo apt-get install tesseract-ocr
```

### Step 3: Verify Installation
```bash
tesseract --version
```

Should show: `tesseract 5.x.x`

## Features

### 1. Text Region Detection
Detects individual words/text blocks with:
- Text content
- Bounding box (x, y, width, height)
- Confidence score (0-1)

### 2. Document Detection
Identifies document-like regions:
- Large rectangular areas with text
- Full text extraction
- Word count
- Bounding box

### 3. Full Text Extraction
Extracts all visible text from the entire frame

## JSON Output Format

```json
{
  "tracked_objects": [...],
  "faces": [...],
  "ocr": {
    "text_regions": [
      {
        "text": "Hello World",
        "confidence": 0.95,
        "bounding_box": {
          "x": 100,
          "y": 200,
          "width": 150,
          "height": 30
        }
      }
    ],
    "documents": [
      {
        "type": "document",
        "bounding_box": {
          "x": 50,
          "y": 50,
          "width": 400,
          "height": 600
        },
        "text": "Full document text here...",
        "confidence": 0.8,
        "word_count": 45
      }
    ],
    "full_text": "All text from entire frame...",
    "ocr_available": true,
    "text_count": 5,
    "document_count": 1
  },
  "processing_time_ms": 350,
  "frame_count": 123
}
```

## Usage Examples

### Example 1: Scan a Document
1. Place document in front of camera
2. System detects document region
3. Extracts all text
4. Returns JSON with text and bounding boxes

### Example 2: Read Signs
1. Point camera at sign/poster
2. System detects text regions
3. Extracts individual words
4. Returns JSON with each word's position

### Example 3: Mixed Detection
1. Person holding a document
2. System detects:
   - Person (YOLO)
   - Face (if visible)
   - Document text (OCR)
3. Returns combined JSON

## Configuration

### Enable/Disable OCR
```python
# In api/routes/webrtc_p2p.py
_processor = CCTVProcessor(enable_ocr=True)  # Enable OCR
_processor = CCTVProcessor(enable_ocr=False)  # Disable OCR
```

### OCR Performance
- **Text Detection**: ~50-100ms per frame
- **Document Detection**: ~100-200ms per frame
- **Combined with person detection**: ~300-500ms total

## Use Cases

### 1. Document Scanner
- Scan documents, receipts, forms
- Extract text for processing
- Archive with searchable text

### 2. Sign Reader
- Read street signs, posters
- Extract information from displays
- Translate text in real-time

### 3. ID Card Scanner
- Detect ID cards/badges
- Extract name, number, etc.
- Verify against database

### 4. Inventory Management
- Read product labels
- Extract barcodes/text
- Track items

### 5. Security + Documentation
- Monitor people AND documents
- Track who accessed what document
- Audit trail with text extraction

## Monitor Display

The monitor page will show:
- **Green boxes** - Detected text regions
- **Blue boxes** - Document regions
- **Cyan boxes** - Tracked persons
- **Text labels** - Extracted text

## API Response

### Success Response:
```json
{
  "ocr": {
    "text_regions": [...],
    "documents": [...],
    "full_text": "...",
    "ocr_available": true,
    "text_count": 5,
    "document_count": 1
  }
}
```

### OCR Not Available:
```json
{
  "ocr": {
    "text_regions": [],
    "documents": [],
    "full_text": "",
    "ocr_available": false
  }
}
```

### OCR Error:
```json
{
  "ocr": {
    "text_regions": [],
    "documents": [],
    "full_text": "",
    "ocr_available": true,
    "error": "Error message here"
  }
}
```

## Testing

### Test OCR:
```python
from api.services.ocr_service import OCRService
import cv2

# Initialize
ocr = OCRService()

# Load test image
image = cv2.imread('test_document.jpg')

# Process
result = ocr.process_frame(image)

# Print results
print(f"Text regions: {result['text_count']}")
print(f"Documents: {result['document_count']}")
print(f"Full text: {result['full_text']}")
```

## Tips for Best Results

### 1. Lighting
- Good, even lighting
- Avoid shadows
- No glare on documents

### 2. Camera Position
- Document should be flat
- Camera perpendicular to document
- Fill frame with document

### 3. Text Quality
- Clear, printed text works best
- Handwriting may be less accurate
- Larger text = better accuracy

### 4. Language
- Default: English
- Add language packs for other languages:
  ```bash
  # Install language data
  tesseract --list-langs  # See available
  ```

## Performance Optimization

### For Real-Time:
- Process every 2-3 frames (not every frame)
- Use lower resolution for OCR
- Disable document detection if not needed

### For Accuracy:
- Use higher resolution
- Preprocess images
- Process every frame

## Troubleshooting

### "pytesseract not installed":
```bash
pip install pytesseract
```

### "Tesseract not found":
- Install Tesseract OCR engine
- Add to PATH
- Or set path in code

### Low Accuracy:
- Improve lighting
- Increase image resolution
- Preprocess image (threshold, denoise)

### Slow Performance:
- Reduce frame rate
- Lower resolution
- Disable document detection

## Files Created

- `api/services/ocr_service.py` - OCR service implementation
- `OCR_SETUP.md` - This setup guide
- Modified `api/services/cctv_processor.py` - Integrated OCR

## Next Steps

1. Install Tesseract OCR
2. Install pytesseract
3. Restart API server
4. Test with a document
5. Check JSON output

The system now detects:
- ✅ People (YOLO)
- ✅ Faces (MediaPipe)
- ✅ Text (Tesseract OCR)
- ✅ Documents (OpenCV + OCR)

All in one unified JSON response! 🎉
