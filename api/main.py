"""
FastAPI application entry point for the Recognition API service.

Registers:
- AuthenticationMiddleware (Bearer token validation)
- GET  /api/v1/health  – liveness probe
- POST /api/v1/recognize – face detection + recognition

Requirements: 5.1, 5.2
"""

import logging
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).parent / ".env")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.middleware.auth import AuthenticationMiddleware
from api.routes.recognize import router as recognize_router
from api.routes.register import router as register_router
from api.routes.users import router as users_router

logging.basicConfig(
    level=os.environ.get("LOG_LEVEL", "INFO"),
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)

app = FastAPI(
    title="Facial Recognition API",
    version="1.0.0",
    description="REST API for face detection and recognition.",
)

# --- Middleware ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(AuthenticationMiddleware, exempt_paths=["/api/v1/health"])

# --- Startup event to load known faces ---
@app.on_event("startup")
async def startup_event():
    """Load known faces into the recognition service on startup."""
    from api.routes.recognize import _recognition_service
    from pathlib import Path
    
    known_faces_dir = Path(__file__).parent / "known_faces"
    _recognition_service.load_known_faces(str(known_faces_dir))

# --- Routers ---
app.include_router(recognize_router, prefix="/api/v1")
app.include_router(register_router, prefix="/api/v1")
app.include_router(users_router, prefix="/api/v1")


# --- Health check (no auth required – exempt via path check in middleware) ---
@app.get("/api/v1/health", tags=["health"])
async def health() -> dict:
    """Return service liveness status."""
    return {"status": "ok"}
