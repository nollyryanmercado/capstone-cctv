"""
Unit tests for AuthenticationMiddleware.

Tests cover:
- Valid token acceptance
- Invalid token rejection
- Missing token handling
- Token format validation
"""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from api.middleware.auth import AuthenticationMiddleware

VALID_TOKEN = "test-secret-token"


def _make_app(token: str = VALID_TOKEN) -> FastAPI:
    """Create a minimal FastAPI app with AuthenticationMiddleware applied."""
    app = FastAPI()
    app.add_middleware(AuthenticationMiddleware, auth_token=token)

    @app.get("/ping")
    async def ping():
        return {"status": "ok"}

    return app


@pytest.fixture()
def client() -> TestClient:
    return TestClient(_make_app(), raise_server_exceptions=True)


# ---------------------------------------------------------------------------
# Valid token
# ---------------------------------------------------------------------------


class TestValidToken:
    def test_valid_bearer_token_returns_200(self, client: TestClient):
        response = client.get("/ping", headers={"Authorization": f"Bearer {VALID_TOKEN}"})
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}

    def test_valid_token_case_insensitive_bearer_prefix(self, client: TestClient):
        """'Bearer' prefix matching should be case-insensitive."""
        response = client.get("/ping", headers={"Authorization": f"BEARER {VALID_TOKEN}"})
        assert response.status_code == 200

    def test_valid_token_with_extra_whitespace_is_trimmed(self, client: TestClient):
        """Leading/trailing whitespace around the token value is stripped."""
        response = client.get("/ping", headers={"Authorization": f"Bearer  {VALID_TOKEN} "})
        # The token with extra spaces won't match after strip – this verifies
        # that stripping happens and the comparison is exact.
        # Extra leading space means the token becomes " test-secret-token" before
        # strip, which after strip equals VALID_TOKEN → should succeed.
        assert response.status_code == 200


# ---------------------------------------------------------------------------
# Invalid token
# ---------------------------------------------------------------------------


class TestInvalidToken:
    def test_wrong_token_returns_401(self, client: TestClient):
        response = client.get("/ping", headers={"Authorization": "Bearer wrong-token"})
        assert response.status_code == 401

    def test_wrong_token_response_body(self, client: TestClient):
        response = client.get("/ping", headers={"Authorization": "Bearer wrong-token"})
        body = response.json()
        assert body["status_code"] == 401
        assert "Unauthorized" in body["error"]

    def test_empty_token_value_returns_401(self, client: TestClient):
        """'Bearer ' with no token value should be rejected."""
        response = client.get("/ping", headers={"Authorization": "Bearer "})
        assert response.status_code == 401

    def test_different_token_returns_401(self, client: TestClient):
        response = client.get("/ping", headers={"Authorization": "Bearer another-token"})
        assert response.status_code == 401


# ---------------------------------------------------------------------------
# Missing token
# ---------------------------------------------------------------------------


class TestMissingToken:
    def test_no_authorization_header_returns_401(self, client: TestClient):
        response = client.get("/ping")
        assert response.status_code == 401

    def test_missing_token_response_body(self, client: TestClient):
        response = client.get("/ping")
        body = response.json()
        assert body["status_code"] == 401
        assert "Unauthorized" in body["error"]
        assert "Authorization header" in body["detail"]

    def test_empty_authorization_header_returns_401(self, client: TestClient):
        response = client.get("/ping", headers={"Authorization": ""})
        assert response.status_code == 401


# ---------------------------------------------------------------------------
# Token format validation
# ---------------------------------------------------------------------------


class TestTokenFormat:
    def test_missing_bearer_prefix_returns_401(self, client: TestClient):
        """Token without 'Bearer ' scheme should be rejected."""
        response = client.get("/ping", headers={"Authorization": VALID_TOKEN})
        assert response.status_code == 401

    def test_basic_auth_scheme_returns_401(self, client: TestClient):
        """Non-Bearer schemes (e.g. Basic) should be rejected."""
        response = client.get("/ping", headers={"Authorization": f"Basic {VALID_TOKEN}"})
        assert response.status_code == 401

    def test_token_scheme_returns_401(self, client: TestClient):
        """'Token' scheme (not Bearer) should be rejected."""
        response = client.get("/ping", headers={"Authorization": f"Token {VALID_TOKEN}"})
        assert response.status_code == 401

    def test_malformed_header_no_space_returns_401(self, client: TestClient):
        """Header value with no space separator should be rejected."""
        response = client.get("/ping", headers={"Authorization": f"Bearer{VALID_TOKEN}"})
        assert response.status_code == 401


# ---------------------------------------------------------------------------
# Environment variable loading
# ---------------------------------------------------------------------------


class TestEnvVarLoading:
    def test_token_loaded_from_env(self, monkeypatch: pytest.MonkeyPatch):
        """Middleware should read AUTH_TOKEN from the environment when no
        token is passed directly to the constructor."""
        monkeypatch.setenv("AUTH_TOKEN", "env-token")
        app = FastAPI()
        app.add_middleware(AuthenticationMiddleware)

        @app.get("/ping")
        async def ping():
            return {"status": "ok"}

        with TestClient(app) as c:
            response = c.get("/ping", headers={"Authorization": "Bearer env-token"})
            assert response.status_code == 200

    def test_missing_env_var_rejects_all_requests(self, monkeypatch: pytest.MonkeyPatch):
        """When AUTH_TOKEN is not set, every request should be rejected."""
        monkeypatch.delenv("AUTH_TOKEN", raising=False)
        app = FastAPI()
        app.add_middleware(AuthenticationMiddleware)

        @app.get("/ping")
        async def ping():
            return {"status": "ok"}

        with TestClient(app) as c:
            response = c.get("/ping", headers={"Authorization": "Bearer anything"})
            assert response.status_code == 401
