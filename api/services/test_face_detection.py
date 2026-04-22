"""
Unit tests for FaceDetectionService.

The face_recognition library requires compiled dlib models that are not
available in the test environment, so it is mocked throughout these tests.
All tests validate the service's own logic (coordinate normalisation, error
handling, empty-result handling) rather than the underlying library.

Requirements covered: 3.2, 3.5, 9.3, 9.4
"""

from unittest.mock import MagicMock, patch

import numpy as np
import pytest

from api.services.face_detection import FaceDetectionService, FaceLocation


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_image(height: int = 100, width: int = 200) -> np.ndarray:
    """Return a valid dummy RGB image as a NumPy array."""
    return np.zeros((height, width, 3), dtype=np.uint8)


# ---------------------------------------------------------------------------
# Tests – single face
# ---------------------------------------------------------------------------

class TestSingleFaceDetection:
    """Requirement 3.2 – detect faces; Requirement 9.4 – normalised coords."""

    def test_single_face_returns_one_location(self):
        """A single face in the image produces exactly one FaceLocation."""
        image = _make_image(height=100, width=200)
        # face_recognition returns (top, right, bottom, left) in pixels
        raw = [(20, 120, 80, 60)]  # pixel coords

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(raw)}):
            service = FaceDetectionService()
            result = service.detect_faces(image)

        assert len(result) == 1

    def test_single_face_coordinates_are_normalised(self):
        """Coordinates must be in the 0-1 range (Requirement 9.4)."""
        image = _make_image(height=100, width=200)
        raw = [(20, 120, 80, 60)]

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(raw)}):
            service = FaceDetectionService()
            result = service.detect_faces(image)

        loc = result[0]
        assert isinstance(loc, FaceLocation)
        assert 0.0 <= loc.top <= 1.0
        assert 0.0 <= loc.right <= 1.0
        assert 0.0 <= loc.bottom <= 1.0
        assert 0.0 <= loc.left <= 1.0

    def test_single_face_coordinate_values(self):
        """Normalised values must equal pixel / dimension."""
        height, width = 100, 200
        image = _make_image(height=height, width=width)
        top_px, right_px, bottom_px, left_px = 20, 120, 80, 60
        raw = [(top_px, right_px, bottom_px, left_px)]

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(raw)}):
            service = FaceDetectionService()
            result = service.detect_faces(image)

        loc = result[0]
        assert loc.top == pytest.approx(top_px / height)
        assert loc.right == pytest.approx(right_px / width)
        assert loc.bottom == pytest.approx(bottom_px / height)
        assert loc.left == pytest.approx(left_px / width)


# ---------------------------------------------------------------------------
# Tests – multiple faces
# ---------------------------------------------------------------------------

class TestMultipleFaceDetection:
    """Requirement 9.3 – detect all visible faces."""

    def test_multiple_faces_returns_correct_count(self):
        """All detected faces are returned (Requirement 9.3)."""
        image = _make_image(height=200, width=400)
        raw = [
            (10, 100, 90, 20),
            (10, 300, 90, 220),
            (110, 200, 190, 120),
        ]

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(raw)}):
            service = FaceDetectionService()
            result = service.detect_faces(image)

        assert len(result) == 3

    def test_multiple_faces_all_normalised(self):
        """Every returned location must have coordinates in 0-1 range."""
        image = _make_image(height=200, width=400)
        raw = [(10, 100, 90, 20), (10, 300, 90, 220)]

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(raw)}):
            service = FaceDetectionService()
            result = service.detect_faces(image)

        for loc in result:
            assert 0.0 <= loc.top <= 1.0
            assert 0.0 <= loc.right <= 1.0
            assert 0.0 <= loc.bottom <= 1.0
            assert 0.0 <= loc.left <= 1.0


# ---------------------------------------------------------------------------
# Tests – no faces
# ---------------------------------------------------------------------------

class TestNoFacesDetected:
    """Requirement 3.5 – return empty result when no faces are present."""

    def test_no_faces_returns_empty_list(self):
        """Empty list is returned when face_recognition finds nothing."""
        image = _make_image()

        with patch.dict("sys.modules", {"face_recognition": _mock_fr([])}):
            service = FaceDetectionService()
            result = service.detect_faces(image)

        assert result == []

    def test_no_faces_result_is_list(self):
        """Return type must always be a list."""
        image = _make_image()

        with patch.dict("sys.modules", {"face_recognition": _mock_fr([])}):
            service = FaceDetectionService()
            result = service.detect_faces(image)

        assert isinstance(result, list)


# ---------------------------------------------------------------------------
# Tests – invalid image handling
# ---------------------------------------------------------------------------

class TestInvalidImageHandling:
    """Requirement 3.5 / 9.4 – graceful handling of bad input."""

    def test_none_input_returns_empty_list(self):
        service = FaceDetectionService()
        assert service.detect_faces(None) == []  # type: ignore[arg-type]

    def test_non_array_input_returns_empty_list(self):
        service = FaceDetectionService()
        assert service.detect_faces("not an image") == []  # type: ignore[arg-type]

    def test_empty_array_returns_empty_list(self):
        service = FaceDetectionService()
        empty = np.zeros((0, 0, 3), dtype=np.uint8)
        assert service.detect_faces(empty) == []

    def test_2d_array_returns_empty_list(self):
        """A 2-D (grayscale) array is not a valid RGB image."""
        service = FaceDetectionService()
        grayscale = np.zeros((100, 200), dtype=np.uint8)
        assert service.detect_faces(grayscale) == []

    def test_library_exception_returns_empty_list(self):
        """If face_recognition raises an unexpected error, return [] gracefully."""
        image = _make_image()
        broken_fr = MagicMock()
        broken_fr.face_locations.side_effect = RuntimeError("model error")

        with patch.dict("sys.modules", {"face_recognition": broken_fr}):
            service = FaceDetectionService()
            result = service.detect_faces(image)

        assert result == []


# ---------------------------------------------------------------------------
# Tests – coordinate normalisation edge cases
# ---------------------------------------------------------------------------

class TestCoordinateNormalisation:
    """Verify normalisation arithmetic for boundary and non-square images."""

    def test_face_at_image_boundary(self):
        """Coordinates at the image edge should normalise to exactly 0 or 1."""
        height, width = 50, 100
        image = _make_image(height=height, width=width)
        raw = [(0, width, height, 0)]  # full-image bounding box

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(raw)}):
            service = FaceDetectionService()
            result = service.detect_faces(image)

        loc = result[0]
        assert loc.top == pytest.approx(0.0)
        assert loc.right == pytest.approx(1.0)
        assert loc.bottom == pytest.approx(1.0)
        assert loc.left == pytest.approx(0.0)

    def test_non_square_image_normalisation(self):
        """Width and height are used independently for x/y normalisation."""
        height, width = 480, 640
        image = _make_image(height=height, width=width)
        raw = [(96, 384, 288, 192)]  # 20% / 60% / 60% / 30%

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(raw)}):
            service = FaceDetectionService()
            result = service.detect_faces(image)

        loc = result[0]
        assert loc.top == pytest.approx(96 / 480)
        assert loc.right == pytest.approx(384 / 640)
        assert loc.bottom == pytest.approx(288 / 480)
        assert loc.left == pytest.approx(192 / 640)


# ---------------------------------------------------------------------------
# Internal helper
# ---------------------------------------------------------------------------

def _mock_fr(raw_locations: list) -> MagicMock:
    """Return a mock face_recognition module that yields *raw_locations*."""
    mock = MagicMock()
    mock.face_locations.return_value = raw_locations
    return mock
