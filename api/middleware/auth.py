"""
Authentication middleware for the Recognition API service.

Validates Bearer tokens from the Authorization header against
the AUTH_TOKEN environment variable.
"""

import logging
import os
from typing import Callable

from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp

logger = logging.getLogger(__name__)


class AuthenticationMiddleware(BaseHTTPMiddleware):
    """
    Middleware that validates Bearer token authentication on all requests.

    Reads the expected token from the AUTH_TOKEN environment variable.
    Returns 401 Unauthorized for requests with missing or invalid tokens.
    Logs all authentication attempts for security monitoring.

    Paths listed in *exempt_paths* are passed through without authentication
    (e.g. health-check endpoints).
    """

    def __init__(
        self,
        app: ASGIApp,
        auth_token: str | None = None,
        exempt_paths: list[str] | None = None,
    ) -> None:
        super().__init__(app)
        # Allow injecting token directly (useful for testing); fall back to env var
        self._auth_token = auth_token or os.environ.get("AUTH_TOKEN", "")
        self._exempt_paths: list[str] = exempt_paths or []
        if not self._auth_token:
            logger.warning(
                "AUTH_TOKEN environment variable is not set. "
                "All authenticated requests will be rejected."
            )

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """Validate the Bearer token before passing the request downstream."""
        # Skip authentication for exempt paths (e.g. health check, websockets)
        if any(request.url.path == p or request.url.path.startswith(p + '/') or request.url.path.startswith(p)
               for p in self._exempt_paths):
            return await call_next(request)

        # For WebSocket upgrades, also accept token via query param
        if request.headers.get("upgrade", "").lower() == "websocket":
            token = request.query_params.get("token", "")
            if token and self._is_valid_token(token):
                return await call_next(request)

        token = self._extract_bearer_token(request)

        if token is None:
            logger.warning(
                "Authentication failed: missing Authorization header. "
                "path=%s method=%s client=%s",
                request.url.path,
                request.method,
                request.client.host if request.client else "unknown",
            )
            return JSONResponse(
                status_code=401,
                content={
                    "error": "Unauthorized",
                    "detail": "Authorization header with Bearer token is required.",
                    "status_code": 401,
                },
            )

        if not self._is_valid_token(token):
            logger.warning(
                "Authentication failed: invalid token. "
                "path=%s method=%s client=%s",
                request.url.path,
                request.method,
                request.client.host if request.client else "unknown",
            )
            return JSONResponse(
                status_code=401,
                content={
                    "error": "Unauthorized",
                    "detail": "Invalid authentication token.",
                    "status_code": 401,
                },
            )

        logger.info(
            "Authentication successful. path=%s method=%s client=%s",
            request.url.path,
            request.method,
            request.client.host if request.client else "unknown",
        )
        return await call_next(request)

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _extract_bearer_token(request: Request) -> str | None:
        """
        Extract the Bearer token from the Authorization header.

        Returns the token string if the header is present and correctly
        formatted as ``Bearer <token>``, otherwise returns None.
        """
        auth_header = request.headers.get("Authorization", "")
        if not auth_header:
            return None

        parts = auth_header.split(" ", 1)
        if len(parts) != 2 or parts[0].lower() != "bearer":
            # Header present but malformed – treat as missing token
            return None

        token = parts[1].strip()
        return token if token else None

    def _is_valid_token(self, token: str) -> bool:
        """Compare the provided token against the configured auth token."""
        return token == self._auth_token
