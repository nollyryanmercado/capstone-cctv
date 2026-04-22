"""
Unit tests for FaceRecognitionService.

The face_recognition library requires compiled dlib models that are not
available in the test environment, so it is mocked throughout these tests.
All tests validate the service's own logic (distance-to-confidence mapping,
threshold application, database loading, error handling) rather than the
underlying library.

Requirements covered: 3.3, 9.2, 9.5, 10.4, 10.5
"""

import json
import os
import tempfile
from unittest.mock import MagicMock, patch

import numpy as np
import pytest

from api.services.face_recognition_service import (
    DEFAULT_THRESHOLD,
    FaceRecognitionService,
    RecognitionMatch,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_encoding(seed: int = 0) -> np.ndarray:
    """Return a deterministic 128-d face encoding."""
    rng = np.random.default_rng(seed)
    return rng.random(128).astype(np.float64)


def _mock_fr(distances: np.ndarray) -> MagicMock:
    """Return a mock face_recognition module whose face_distance returns *distances*."""
    mock = MagicMock()
    mock.face_distance.return_value = distances
    return mock


# ---------------------------------------------------------------------------
# Tests – empty database
# ---------------------------------------------------------------------------

class TestEmptyDatabase:
    """Service with no loaded faces should always return unrecognized."""

    def test_returns_recognition_match(self):
        service = FaceRecognitionService()
        result = service.recognize_face(_make_encoding())
        assert isinstance(result, RecognitionMatch)

    def test_identity_is_none(self):
        service = FaceRecognitionService()
        result = service.recognize_face(_make_encoding())
        assert result.identity is None

    def test_recognized_is_false(self):
        service = FaceRecognitionService()
        result = service.recognize_face(_make_encoding())
        assert result.recognized is False

    def test_confidence_is_zero(self):
        service = FaceRecognitionService()
        result = service.recognize_face(_make_encoding())
        assert result.confidence == 0.0


# ---------------------------------------------------------------------------
# Tests – known face matching
# ---------------------------------------------------------------------------

class TestKnownFaceMatching:
    """Requirement 3.3, 9.2, 9.5 – match encodings and return identity/confidence."""

    def _service_with_one_face(self, name: str = "Alice") -> FaceRecognitionService:
        service = FaceRecognitionService()
        service._known_names = [name]
        service._known_encodings = [_make_encoding(seed=1)]
        return service

    def test_exact_match_returns_identity(self):
        """Distance 0 → perfect match → identity returned."""
        service = self._service_with_one_face("Alice")
        distances = np.array([0.0])

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.identity == "Alice"
        assert result.recognized is True

    def test_exact_match_confidence_is_one(self):
        """Distance 0 → confidence 1.0."""
        service = self._service_with_one_face()
        distances = np.array([0.0])

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.confidence == pytest.approx(1.0)

    def test_match_at_threshold_boundary(self):
        """Distance exactly equal to threshold → recognized."""
        service = self._service_with_one_face("Bob")
        distances = np.array([DEFAULT_THRESHOLD])  # 0.6

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.recognized is True
        assert result.identity == "Bob"
        assert result.confidence == pytest.approx(1.0 - DEFAULT_THRESHOLD)

    def test_distance_just_above_threshold_is_unknown(self):
        """Distance slightly above threshold → not recognized."""
        service = self._service_with_one_face()
        distances = np.array([DEFAULT_THRESHOLD + 0.001])

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.recognized is False
        assert result.identity is None

    def test_confidence_formula(self):
        """confidence = 1.0 - distance for any distance value."""
        service = self._service_with_one_face()
        distance = 0.35
        distances = np.array([distance])

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.confidence == pytest.approx(1.0 - distance)

    def test_best_match_selected_from_multiple_known_faces(self):
        """The closest known face (lowest distance) is returned."""
        service = FaceRecognitionService()
        service._known_names = ["Alice", "Bob", "Carol"]
        service._known_encodings = [_make_encoding(i) for i in range(3)]
        # Bob has the smallest distance
        distances = np.array([0.5, 0.2, 0.4])

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.identity == "Bob"
        assert result.confidence == pytest.approx(1.0 - 0.2)

    def test_high_confidence_match(self):
        """Low distance → high confidence score."""
        service = self._service_with_one_face("Alice")
        distances = np.array([0.1])

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.confidence == pytest.approx(0.9)
        assert result.recognized is True

    def test_low_confidence_no_match(self):
        """High distance → low confidence, not recognized."""
        service = self._service_with_one_face()
        distances = np.array([0.9])

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.recognized is False
        assert result.confidence == pytest.approx(0.1)


# ---------------------------------------------------------------------------
# Tests – confidence threshold configuration
# ---------------------------------------------------------------------------

class TestConfidenceThreshold:
    """Requirement 10.4 – configurable recognition threshold."""

    def test_default_threshold_is_0_6(self):
        service = FaceRecognitionService()
        assert service.threshold == pytest.approx(DEFAULT_THRESHOLD)
        assert service.threshold == pytest.approx(0.6)

    def test_custom_threshold_applied(self):
        """A stricter threshold (0.4) rejects a distance that 0.6 would accept."""
        service = FaceRecognitionService(threshold=0.4)
        service._known_names = ["Alice"]
        service._known_encodings = [_make_encoding()]
        distances = np.array([0.5])  # within 0.6 but outside 0.4

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.recognized is False

    def test_lenient_threshold_accepts_larger_distance(self):
        """A lenient threshold (0.8) accepts a distance that 0.6 would reject."""
        service = FaceRecognitionService(threshold=0.8)
        service._known_names = ["Alice"]
        service._known_encodings = [_make_encoding()]
        distances = np.array([0.7])  # outside 0.6 but within 0.8

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.recognized is True
        assert result.identity == "Alice"

    def test_zero_threshold_only_exact_match(self):
        """Threshold 0 means only a perfect match (distance 0) is recognized."""
        service = FaceRecognitionService(threshold=0.0)
        service._known_names = ["Alice"]
        service._known_encodings = [_make_encoding()]

        # distance 0 → recognized
        with patch.dict("sys.modules", {"face_recognition": _mock_fr(np.array([0.0]))}):
            result = service.recognize_face(_make_encoding())
        assert result.recognized is True

        # distance 0.001 → not recognized
        with patch.dict("sys.modules", {"face_recognition": _mock_fr(np.array([0.001]))}):
            result = service.recognize_face(_make_encoding())
        assert result.recognized is False


# ---------------------------------------------------------------------------
# Tests – unknown face handling
# ---------------------------------------------------------------------------

class TestUnknownFaceHandling:
    """Requirement 9.5 – return null identity for unrecognized faces."""

    def test_unknown_face_identity_is_none(self):
        service = FaceRecognitionService()
        service._known_names = ["Alice"]
        service._known_encodings = [_make_encoding()]
        distances = np.array([0.9])  # far away

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.identity is None

    def test_unknown_face_recognized_is_false(self):
        service = FaceRecognitionService()
        service._known_names = ["Alice"]
        service._known_encodings = [_make_encoding()]
        distances = np.array([0.9])

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.recognized is False

    def test_confidence_still_returned_for_unknown(self):
        """Even for unknown faces, a non-negative confidence is returned."""
        service = FaceRecognitionService()
        service._known_names = ["Alice"]
        service._known_encodings = [_make_encoding()]
        distances = np.array([0.75])

        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.confidence == pytest.approx(0.25)
        assert result.recognized is False


# ---------------------------------------------------------------------------
# Tests – face_recognition library error handling
# ---------------------------------------------------------------------------

class TestLibraryErrorHandling:
    """Service must degrade gracefully when face_recognition raises an error."""

    def test_library_exception_returns_unrecognized(self):
        service = FaceRecognitionService()
        service._known_names = ["Alice"]
        service._known_encodings = [_make_encoding()]

        broken_fr = MagicMock()
        broken_fr.face_distance.side_effect = RuntimeError("model error")

        with patch.dict("sys.modules", {"face_recognition": broken_fr}):
            result = service.recognize_face(_make_encoding())

        assert result.identity is None
        assert result.recognized is False
        assert result.confidence == 0.0


# ---------------------------------------------------------------------------
# Tests – load_known_faces
# ---------------------------------------------------------------------------

class TestLoadKnownFaces:
    """Requirement 3.3, 10.5 – load encodings from directory."""

    def test_loads_npy_files(self, tmp_path):
        """Each .npy file in the directory is loaded as a known face."""
        enc1 = _make_encoding(seed=10)
        enc2 = _make_encoding(seed=20)
        np.save(tmp_path / "alice.npy", enc1)
        np.save(tmp_path / "bob.npy", enc2)

        service = FaceRecognitionService()
        service.load_known_faces(str(tmp_path))

        assert len(service._known_encodings) == 2
        assert len(service._known_names) == 2

    def test_names_default_to_file_stem(self, tmp_path):
        """Without metadata.json, the file stem is used as the display name."""
        np.save(tmp_path / "john_doe.npy", _make_encoding())

        service = FaceRecognitionService()
        service.load_known_faces(str(tmp_path))

        assert "john_doe" in service._known_names

    def test_metadata_json_overrides_name(self, tmp_path):
        """metadata.json 'name' field replaces the file stem."""
        np.save(tmp_path / "john_doe.npy", _make_encoding())
        metadata = {"john_doe": {"name": "John Doe"}}
        (tmp_path / "metadata.json").write_text(json.dumps(metadata))

        service = FaceRecognitionService()
        service.load_known_faces(str(tmp_path))

        assert "John Doe" in service._known_names
        assert "john_doe" not in service._known_names

    def test_metadata_partial_override(self, tmp_path):
        """Only faces listed in metadata.json get their name overridden."""
        np.save(tmp_path / "alice.npy", _make_encoding(seed=1))
        np.save(tmp_path / "bob.npy", _make_encoding(seed=2))
        metadata = {"alice": {"name": "Alice Smith"}}
        (tmp_path / "metadata.json").write_text(json.dumps(metadata))

        service = FaceRecognitionService()
        service.load_known_faces(str(tmp_path))

        assert "Alice Smith" in service._known_names
        assert "bob" in service._known_names

    def test_encodings_cached_in_memory(self, tmp_path):
        """Loaded encodings are stored in the instance cache."""
        enc = _make_encoding(seed=5)
        np.save(tmp_path / "person.npy", enc)

        service = FaceRecognitionService()
        service.load_known_faces(str(tmp_path))

        assert len(service._known_encodings) == 1
        np.testing.assert_array_equal(service._known_encodings[0], enc)

    def test_non_npy_files_are_ignored(self, tmp_path):
        """Files that are not .npy (e.g. .jpg, .txt) are skipped."""
        np.save(tmp_path / "alice.npy", _make_encoding())
        (tmp_path / "readme.txt").write_text("ignore me")
        (tmp_path / "photo.jpg").write_bytes(b"\xff\xd8\xff")

        service = FaceRecognitionService()
        service.load_known_faces(str(tmp_path))

        assert len(service._known_encodings) == 1

    def test_missing_directory_results_in_empty_cache(self):
        """A non-existent directory leaves the cache empty (no exception)."""
        service = FaceRecognitionService()
        service.load_known_faces("/nonexistent/path/to/faces")

        assert service._known_names == []
        assert service._known_encodings == []

    def test_corrupt_npy_file_is_skipped(self, tmp_path):
        """A corrupt .npy file is skipped; valid files are still loaded."""
        np.save(tmp_path / "good.npy", _make_encoding())
        (tmp_path / "bad.npy").write_bytes(b"not a numpy file")

        service = FaceRecognitionService()
        service.load_known_faces(str(tmp_path))

        assert len(service._known_encodings) == 1

    def test_empty_directory_results_in_empty_cache(self, tmp_path):
        """An empty directory leaves the cache empty."""
        service = FaceRecognitionService()
        service.load_known_faces(str(tmp_path))

        assert service._known_names == []
        assert service._known_encodings == []

    def test_reload_replaces_previous_cache(self, tmp_path):
        """Calling load_known_faces again replaces the existing cache."""
        dir1 = tmp_path / "set1"
        dir1.mkdir()
        np.save(dir1 / "alice.npy", _make_encoding(seed=1))
        np.save(dir1 / "bob.npy", _make_encoding(seed=2))

        dir2 = tmp_path / "set2"
        dir2.mkdir()
        np.save(dir2 / "carol.npy", _make_encoding(seed=3))

        service = FaceRecognitionService()
        service.load_known_faces(str(dir1))
        assert len(service._known_encodings) == 2

        service.load_known_faces(str(dir2))
        assert len(service._known_encodings) == 1
        assert service._known_names == ["carol"]

    def test_corrupt_metadata_json_falls_back_to_stem(self, tmp_path):
        """If metadata.json is malformed, file stems are used as names."""
        np.save(tmp_path / "alice.npy", _make_encoding())
        (tmp_path / "metadata.json").write_text("{ invalid json }")

        service = FaceRecognitionService()
        service.load_known_faces(str(tmp_path))

        assert "alice" in service._known_names

    def test_load_then_recognize_integration(self, tmp_path):
        """End-to-end: load faces, then recognize one of them."""
        enc = _make_encoding(seed=42)
        np.save(tmp_path / "alice.npy", enc)

        service = FaceRecognitionService()
        service.load_known_faces(str(tmp_path))

        distances = np.array([0.3])
        with patch.dict("sys.modules", {"face_recognition": _mock_fr(distances)}):
            result = service.recognize_face(_make_encoding())

        assert result.identity == "alice"
        assert result.recognized is True
        assert result.confidence == pytest.approx(0.7)
