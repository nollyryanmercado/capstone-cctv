"""
Integration tests for POST /api/v1/recognize endpoint.

Uses FastAPI TestClient with mocked FaceDetectionService and
FaceRecognitionService so no real face_recognition / dlib models are needed.

Requirements: 3.1, 3.2, 3.3, 3.4, 9.1
"""

import io
import os
import struct
import threading
import time
import zlib
from concurrent.futures import ThreadPoolExecutor, as_completed
from unittest.mock import MagicMock, patch

import numpy as np
import pytest
from fastapi.testclient import TestClient

# ---------------------------------------------------------------------------
# Helpers to build minimal valid JPEG / PNG bytes in-memory
# ---------------------------------------------------------------------------

def _minimal_jpeg() -> bytes:
    """Return a tiny but structurally valid 1×1 white JPEG."""
    # Smallest valid JPEG (1×1 white pixel) – hand-crafted bytes
    return (
        b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00"
        b"\xff\xdb\x00C\x00\x08\x06\x06\x07\x06\x05\x08\x07\x07\x07\t\t"
        b"\x08\n\x0c\x14\r\x0c\x0b\x0b\x0c\x19\x12\x13\x0f\x14\x1d\x1a"
        b"\x1f\x1e\x1d\x1a\x1c\x1c $.' \",#\x1c\x1c(7),01444\x1f'9=82<.342\x1e"
        b"\xff\xc0\x00\x0b\x08\x00\x01\x00\x01\x01\x01\x11\x00"
        b"\xff\xc4\x00\x1f\x00\x00\x01\x05\x01\x01\x01\x01\x01\x01\x00\x00"
        b"\x00\x00\x00\x00\x00\x00\x01\x02\x03\x04\x05\x06\x07\x08\t\n\x0b"
        b"\xff\xc4\x00\xb5\x10\x00\x02\x01\x03\x03\x02\x04\x03\x05\x05\x04"
        b"\x04\x00\x00\x01}\x01\x02\x03\x00\x04\x11\x05\x12!1A\x06\x13Qa"
        b"\x07\"q\x142\x81\x91\xa1\x08#B\xb1\xc1\x15R\xd1\xf0$3br"
        b"\x82\t\n\x16\x17\x18\x19\x1a%&'()*456789:CDEFGHIJ"
        b"STUVWXYZ\xff\xda\x00\x08\x01\x01\x00\x00?\x00\xfb\xd4P\x00\x00\x00\xff\xd9"
    )


def _minimal_png() -> bytes:
    """Return a minimal 1×1 white PNG."""
    def _chunk(name: bytes, data: bytes) -> bytes:
        c = struct.pack(">I", len(data)) + name + data
        return c + struct.pack(">I", zlib.crc32(name + data) & 0xFFFFFFFF)

    signature = b"\x89PNG\r\n\x1a\n"
    ihdr_data = struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0)
    ihdr = _chunk(b"IHDR", ihdr_data)
    raw_row = b"\x00\xff\xff\xff"  # filter byte + RGB
    compressed = zlib.compress(raw_row)
    idat = _chunk(b"IDAT", compressed)
    iend = _chunk(b"IEND", b"")
    return signature + ihdr + idat + iend


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

AUTH_TOKEN = "test-secret-token"

os.environ["AUTH_TOKEN"] = AUTH_TOKEN


@pytest.fixture(scope="module")
def client():
    """TestClient with auth middleware configured."""
    from api.main import app
    with TestClient(app, raise_server_exceptions=True) as c:
        yield c


@pytest.fixture
def auth_headers():
    return {"Authorization": f"Bearer {AUTH_TOKEN}"}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _post_image(client, data: bytes, content_type: str, headers: dict):
    return client.post(
        "/api/v1/recognize",
        files={"image": ("test.img", io.BytesIO(data), content_type)},
        headers=headers,
    )


# ---------------------------------------------------------------------------
# 20.4 – Integration tests
# ---------------------------------------------------------------------------

class TestRecognizeEndpointAuth:
    """Authentication enforcement (Req 5.2)."""

    def test_missing_auth_returns_401(self, client):
        resp = _post_image(client, _minimal_jpeg(), "image/jpeg", {})
        assert resp.status_code == 401

    def test_invalid_token_returns_401(self, client):
        resp = _post_image(client, _minimal_jpeg(), "image/jpeg",
                           {"Authorization": "Bearer wrong-token"})
        assert resp.status_code == 401

    def test_valid_token_passes_auth(self, client, auth_headers):
        with patch("api.routes.recognize._detection_service") as mock_det:
            mock_det.detect_faces.return_value = []
            resp = _post_image(client, _minimal_jpeg(), "image/jpeg", auth_headers)
        assert resp.status_code == 200


class TestRecognizeEndpointValidation:
    """Input validation (Req 3.1, 3.6)."""

    def test_invalid_content_type_returns_400(self, client, auth_headers):
        resp = _post_image(client, b"GIF89a...", "image/gif", auth_headers)
        assert resp.status_code == 400
        body = resp.json()
        assert "detail" in body

    def test_invalid_magic_bytes_returns_400(self, client, auth_headers):
        # Content-type says JPEG but bytes are garbage
        resp = _post_image(client, b"\x00\x00\x00\x00garbage", "image/jpeg", auth_headers)
        assert resp.status_code == 400

    def test_oversized_image_returns_413(self, client, auth_headers):
        big = b"\xff\xd8\xff" + b"\x00" * (10 * 1024 * 1024 + 1)
        resp = _post_image(client, big, "image/jpeg", auth_headers)
        assert resp.status_code == 413

    def test_valid_jpeg_accepted(self, client, auth_headers):
        with patch("api.routes.recognize._detection_service") as mock_det:
            mock_det.detect_faces.return_value = []
            resp = _post_image(client, _minimal_jpeg(), "image/jpeg", auth_headers)
        assert resp.status_code == 200

    def test_valid_png_accepted(self, client, auth_headers):
        with patch("api.routes.recognize._detection_service") as mock_det:
            mock_det.detect_faces.return_value = []
            resp = _post_image(client, _minimal_png(), "image/png", auth_headers)
        assert resp.status_code == 200


class TestRecognizeEndpointProcessing:
    """Request processing pipeline (Req 3.2, 3.3, 3.4, 9.3)."""

    def test_no_faces_returns_empty_list(self, client, auth_headers):
        with patch("api.routes.recognize._detection_service") as mock_det:
            mock_det.detect_faces.return_value = []
            resp = _post_image(client, _minimal_jpeg(), "image/jpeg", auth_headers)
        assert resp.status_code == 200
        body = resp.json()
        assert body["faces"] == []
        assert body["face_count"] == 0
        assert "processing_time_ms" in body

    def test_detected_face_calls_recognition(self, client, auth_headers):
        import sys
        from api.services.face_detection import FaceLocation
        from api.services.face_recognition_service import RecognitionMatch

        fake_loc = FaceLocation(top=0.1, right=0.6, bottom=0.5, left=0.2)
        fake_match = RecognitionMatch(identity="Alice", confidence=0.9, recognized=True)

        mock_fr = MagicMock()
        mock_fr.face_encodings.return_value = [np.zeros(128)]

        with patch("api.routes.recognize._detection_service") as mock_det, \
             patch("api.routes.recognize._recognition_service") as mock_rec, \
             patch.dict(sys.modules, {"face_recognition": mock_fr}):
            mock_det.detect_faces.return_value = [fake_loc]
            mock_rec.recognize_face.return_value = fake_match

            resp = _post_image(client, _minimal_jpeg(), "image/jpeg", auth_headers)

        assert resp.status_code == 200
        body = resp.json()
        assert body["face_count"] == 1
        face = body["faces"][0]
        assert face["identity"] == "Alice"
        assert face["recognized"] is True
        assert 0.0 <= face["confidence"] <= 1.0

    def test_response_structure(self, client, auth_headers):
        with patch("api.routes.recognize._detection_service") as mock_det:
            mock_det.detect_faces.return_value = []
            resp = _post_image(client, _minimal_jpeg(), "image/jpeg", auth_headers)
        body = resp.json()
        assert set(body.keys()) >= {"faces", "processing_time_ms", "face_count"}

    def test_face_location_normalized(self, client, auth_headers):
        """Coordinates in response must be in [0, 1] range (Req 9.4)."""
        import sys
        from api.services.face_detection import FaceLocation
        from api.services.face_recognition_service import RecognitionMatch

        fake_loc = FaceLocation(top=0.2, right=0.8, bottom=0.7, left=0.1)
        fake_match = RecognitionMatch(identity=None, confidence=0.3, recognized=False)

        mock_fr = MagicMock()
        mock_fr.face_encodings.return_value = [np.zeros(128)]

        with patch("api.routes.recognize._detection_service") as mock_det, \
             patch("api.routes.recognize._recognition_service") as mock_rec, \
             patch.dict(sys.modules, {"face_recognition": mock_fr}):
            mock_det.detect_faces.return_value = [fake_loc]
            mock_rec.recognize_face.return_value = fake_match

            resp = _post_image(client, _minimal_jpeg(), "image/jpeg", auth_headers)

        body = resp.json()
        loc = body["faces"][0]["location"]
        for coord in ("top", "right", "bottom", "left"):
            assert 0.0 <= loc[coord] <= 1.0, f"{coord} out of range"

    def test_unknown_face_identity_is_null(self, client, auth_headers):
        import sys
        from api.services.face_detection import FaceLocation
        from api.services.face_recognition_service import RecognitionMatch

        fake_loc = FaceLocation(top=0.1, right=0.6, bottom=0.5, left=0.2)
        fake_match = RecognitionMatch(identity=None, confidence=0.2, recognized=False)

        mock_fr = MagicMock()
        mock_fr.face_encodings.return_value = [np.zeros(128)]

        with patch("api.routes.recognize._detection_service") as mock_det, \
             patch("api.routes.recognize._recognition_service") as mock_rec, \
             patch.dict(sys.modules, {"face_recognition": mock_fr}):
            mock_det.detect_faces.return_value = [fake_loc]
            mock_rec.recognize_face.return_value = fake_match

            resp = _post_image(client, _minimal_jpeg(), "image/jpeg", auth_headers)

        body = resp.json()
        assert body["faces"][0]["identity"] is None
        assert body["faces"][0]["recognized"] is False


class TestRecognizeEndpointPerformance:
    """Performance requirements (Req 3.4, 9.1)."""

    def test_response_time_under_2_seconds(self, client, auth_headers):
        """Response must arrive within 2 seconds (Req 3.4)."""
        with patch("api.routes.recognize._detection_service") as mock_det:
            mock_det.detect_faces.return_value = []
            start = time.monotonic()
            resp = _post_image(client, _minimal_jpeg(), "image/jpeg", auth_headers)
            elapsed = time.monotonic() - start

        assert resp.status_code == 200
        assert elapsed < 2.0, f"Response took {elapsed:.2f}s, expected < 2s"

    def test_concurrent_requests(self, client, auth_headers):
        """10 simultaneous requests must all succeed (Req 9.1)."""
        n = 10

        def _send(_):
            with patch("api.routes.recognize._detection_service") as mock_det:
                mock_det.detect_faces.return_value = []
                return _post_image(client, _minimal_jpeg(), "image/jpeg", auth_headers)

        with ThreadPoolExecutor(max_workers=n) as pool:
            futures = [pool.submit(_send, i) for i in range(n)]
            results = [f.result() for f in as_completed(futures)]

        statuses = [r.status_code for r in results]
        assert all(s == 200 for s in statuses), f"Some requests failed: {statuses}"


class TestHealthEndpoint:
    """Health check endpoint (no auth required)."""

    def test_health_returns_200_without_auth(self, client):
        resp = client.get("/api/v1/health")
        assert resp.status_code == 200
        assert resp.json()["status"] == "ok"
