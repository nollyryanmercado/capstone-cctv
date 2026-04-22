"""
Mock face recognition for school project.
Simple implementation without dlib dependency.
"""

import hashlib
import numpy as np
from typing import List, Tuple


def face_locations(image_array: np.ndarray, model: str = "hog") -> List[Tuple[int, int, int, int]]:
    """Find faces in image using basic image processing."""
    if image_array is None or image_array.size == 0:
        return []
    
    try:
        height, width = image_array.shape[:2]
        
        # Convert to grayscale
        if len(image_array.shape) == 3:
            gray = np.mean(image_array, axis=2).astype(np.uint8)
        else:
            gray = image_array
        
        # Check different regions for face-like areas
        grid_size = 8
        cell_height = height // grid_size
        cell_width = width // grid_size
        
        face_candidates = []
        
        for row in range(grid_size - 2):
            for col in range(grid_size - 2):
                top = row * cell_height
                bottom = (row + 3) * cell_height
                left = col * cell_width
                right = (col + 3) * cell_width
                
                region = gray[top:bottom, left:right]
                
                if region.size == 0:
                    continue
                
                mean_intensity = np.mean(region)
                std_intensity = np.std(region)
                
                # Face regions have medium brightness and some variation
                if 60 < mean_intensity < 200 and std_intensity > 15:
                    face_score = std_intensity * (1 - abs(mean_intensity - 128) / 128)
                    face_candidates.append((face_score, (top, right, bottom, left)))
        
        # Return best match
        if face_candidates:
            face_candidates.sort(key=lambda x: x[0], reverse=True)
            return [face_candidates[0][1]]
        
        return []
        
    except Exception:
        # Fallback to center if something goes wrong
        height, width = image_array.shape[:2]
        center_top = height // 3
        center_bottom = 2 * height // 3
        center_left = width // 3
        center_right = 2 * width // 3
        return [(center_top, center_right, center_bottom, center_left)]


def face_encodings(image_array: np.ndarray, known_face_locations: List[Tuple[int, int, int, int]]) -> List[np.ndarray]:
    """Generate face encodings from image hash."""
    if not known_face_locations:
        return []
    
    # Create encoding from image hash
    image_bytes = image_array.tobytes()
    image_hash = hashlib.sha256(image_bytes).hexdigest()
    
    # Convert to 128-dimensional vector
    encoding = np.array([
        int(image_hash[i:i+2], 16) / 255.0 - 0.5
        for i in range(0, min(256, len(image_hash)), 2)
    ])
    
    # Make sure it's 128 dimensions
    if len(encoding) < 128:
        encoding = np.pad(encoding, (0, 128 - len(encoding)), mode='constant')
    else:
        encoding = encoding[:128]
    
    return [encoding]


def compare_faces(known_encodings: List[np.ndarray], face_encoding: np.ndarray, tolerance: float = 0.6) -> List[bool]:
    """Compare face encodings."""
    if not known_encodings:
        return []
    
    matches = []
    for known_encoding in known_encodings:
        # Calculate similarity
        dot_product = np.dot(known_encoding, face_encoding)
        norm_a = np.linalg.norm(known_encoding)
        norm_b = np.linalg.norm(face_encoding)
        
        if norm_a == 0 or norm_b == 0:
            similarity = 0
        else:
            similarity = dot_product / (norm_a * norm_b)
        
        distance = 1 - abs(similarity)
        matches.append(distance < (tolerance * 1.5))  # More lenient for POC
    
    return matches


def face_distance(known_encodings: List[np.ndarray], face_encoding: np.ndarray) -> List[float]:
    """Calculate distance between face encodings."""
    if not known_encodings:
        return []
    
    distances = []
    for known_encoding in known_encodings:
        dot_product = np.dot(known_encoding, face_encoding)
        norm_a = np.linalg.norm(known_encoding)
        norm_b = np.linalg.norm(face_encoding)
        
        if norm_a == 0 or norm_b == 0:
            distance = 1.0
        else:
            similarity = dot_product / (norm_a * norm_b)
            distance = 1 - abs(similarity)
        
        distance = distance * 0.7  # Make more lenient
        distances.append(max(0, distance))
    
    return distances