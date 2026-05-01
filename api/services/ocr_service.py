"""
OCR Service for text detection and extraction from images.
Uses Tesseract OCR engine via pytesseract.
"""

import cv2
import numpy as np
import logging
import os
import sys
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

# Try to import pytesseract
try:
    import pytesseract
    
    # Auto-detect Tesseract installation on Windows
    if sys.platform == 'win32':
        possible_paths = [
            r'C:\Program Files\Tesseract-OCR\tesseract.exe',
            r'C:\Program Files (x86)\Tesseract-OCR\tesseract.exe',
            r'C:\Tesseract-OCR\tesseract.exe',
        ]
        
        # Check if tesseract is in PATH
        tesseract_in_path = False
        try:
            pytesseract.get_tesseract_version()
            tesseract_in_path = True
            logger.info("[OCR] Tesseract found in PATH")
        except:
            pass
        
        # If not in PATH, try common installation locations
        if not tesseract_in_path:
            for path in possible_paths:
                if os.path.exists(path):
                    pytesseract.pytesseract.tesseract_cmd = path
                    logger.info(f"[OCR] Tesseract found at: {path}")
                    break
    
    TESSERACT_AVAILABLE = True
    logger.info("[OCR] Tesseract OCR available")
except ImportError:
    TESSERACT_AVAILABLE = False
    logger.warning("[OCR] pytesseract not installed - OCR disabled")
    logger.warning("[OCR] Run: pip install pytesseract")


class OCRService:
    """Service for detecting and extracting text from images."""
    
    def __init__(self):
        """Initialize OCR service."""
        self.available = TESSERACT_AVAILABLE
        
        if self.available:
            # Test if Tesseract is properly installed
            try:
                pytesseract.get_tesseract_version()
                logger.info("[OCR] Tesseract OCR initialized successfully")
            except Exception as e:
                logger.error(f"[OCR] Tesseract not found: {e}")
                self.available = False
    
    def preprocess_for_ocr(self, image: np.ndarray) -> np.ndarray:
        """
        Preprocess image for better OCR results.
        
        Args:
            image: Input image (BGR format)
            
        Returns:
            Preprocessed grayscale image
        """
        # Convert to grayscale
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        
        # Apply thresholding to get black text on white background
        # Use adaptive thresholding for better results with varying lighting
        thresh = cv2.adaptiveThreshold(
            gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, 
            cv2.THRESH_BINARY, 11, 2
        )
        
        # Denoise
        denoised = cv2.fastNlMeansDenoising(thresh, None, 10, 7, 21)
        
        return denoised
    
    def detect_text_regions(self, image: np.ndarray) -> List[Dict[str, Any]]:
        """
        Detect regions containing text in the image.
        
        Args:
            image: Input image (BGR format)
            
        Returns:
            List of text regions with bounding boxes
        """
        if not self.available:
            return []
        
        try:
            # Get detailed OCR data including bounding boxes
            data = pytesseract.image_to_data(
                image, 
                output_type=pytesseract.Output.DICT,
                config='--psm 11'  # Sparse text detection
            )
            
            text_regions = []
            n_boxes = len(data['text'])
            
            for i in range(n_boxes):
                # Filter out empty text and low confidence
                if int(data['conf'][i]) > 30 and data['text'][i].strip():
                    x, y, w, h = data['left'][i], data['top'][i], data['width'][i], data['height'][i]
                    text = data['text'][i].strip()
                    confidence = int(data['conf'][i])
                    
                    text_regions.append({
                        'text': text,
                        'confidence': confidence / 100.0,  # Normalize to 0-1
                        'bounding_box': {
                            'x': x,
                            'y': y,
                            'width': w,
                            'height': h
                        }
                    })
            
            return text_regions
            
        except Exception as e:
            logger.error(f"[OCR] Text detection failed: {e}")
            return []
    
    def extract_text(self, image: np.ndarray, preprocess: bool = True) -> str:
        """
        Extract all text from image as a single string.
        
        Args:
            image: Input image (BGR format)
            preprocess: Whether to preprocess image for better OCR
            
        Returns:
            Extracted text as string
        """
        if not self.available:
            return ""
        
        try:
            if preprocess:
                image = self.preprocess_for_ocr(image)
            
            # Extract text
            text = pytesseract.image_to_string(image, config='--psm 6')
            return text.strip()
            
        except Exception as e:
            logger.error(f"[OCR] Text extraction failed: {e}")
            return ""
    
    def detect_documents(self, image: np.ndarray) -> List[Dict[str, Any]]:
        """
        Detect document-like regions in the image (rectangles with text).
        
        Args:
            image: Input image (BGR format)
            
        Returns:
            List of detected documents with bounding boxes and extracted text
        """
        documents = []
        
        try:
            # Convert to grayscale
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
            
            # Apply edge detection
            edges = cv2.Canny(gray, 50, 150)
            
            # Find contours
            contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            for contour in contours:
                # Get bounding rectangle
                x, y, w, h = cv2.boundingRect(contour)
                
                # Filter by size (documents are usually large rectangles)
                area = w * h
                aspect_ratio = w / h if h > 0 else 0
                
                # Document-like: large area, reasonable aspect ratio
                if area > 10000 and 0.5 < aspect_ratio < 2.0:
                    # Crop the region
                    doc_region = image[y:y+h, x:x+w]
                    
                    # Extract text from this region
                    text = self.extract_text(doc_region, preprocess=True)
                    
                    # Only include if text was found
                    if text and len(text) > 10:  # At least 10 characters
                        documents.append({
                            'type': 'document',
                            'bounding_box': {
                                'x': x,
                                'y': y,
                                'width': w,
                                'height': h
                            },
                            'text': text,
                            'confidence': 0.8,  # Approximate confidence
                            'word_count': len(text.split())
                        })
            
            return documents
            
        except Exception as e:
            logger.error(f"[OCR] Document detection failed: {e}")
            return []
    
    def process_frame(self, frame: np.ndarray, detect_documents: bool = True) -> Dict[str, Any]:
        """
        Process a frame for OCR - detect text and optionally documents.
        
        Args:
            frame: Input frame (BGR format)
            detect_documents: Whether to detect document regions
            
        Returns:
            Dictionary with OCR results
        """
        if not self.available:
            return {
                'text_regions': [],
                'documents': [],
                'full_text': '',
                'ocr_available': False
            }
        
        try:
            # Detect individual text regions
            text_regions = self.detect_text_regions(frame)
            
            # Detect document regions if requested
            documents = []
            if detect_documents:
                documents = self.detect_documents(frame)
            
            # Extract full text from entire frame
            full_text = self.extract_text(frame, preprocess=True)
            
            return {
                'text_regions': text_regions,
                'documents': documents,
                'full_text': full_text,
                'ocr_available': True,
                'text_count': len(text_regions),
                'document_count': len(documents)
            }
            
        except Exception as e:
            logger.error(f"[OCR] Frame processing failed: {e}")
            return {
                'text_regions': [],
                'documents': [],
                'full_text': '',
                'ocr_available': True,
                'error': str(e)
            }
