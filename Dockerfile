# GuardianEye CCTV System - Docker Image
# Multi-stage build for optimized image size

# Stage 1: Base image with Python dependencies
FROM python:3.11-slim as base

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    libgl1-mesa-glx \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    wget \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements file
COPY api/requirements.txt /app/api/requirements.txt

# Install Python dependencies
RUN pip install --no-cache-dir -r /app/api/requirements.txt

# Stage 2: Application image
FROM base as app

# Set environment variables
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    AUTH_TOKEN=your-secret-token \
    LOG_LEVEL=INFO

# Copy application code
COPY api/ /app/api/
COPY web/ /app/web/
COPY config.json /app/config.json
COPY start_dual_server.py /app/start_dual_server.py

# Download YOLO weights if not present
RUN if [ ! -f /app/api/yolov3-tiny.weights ]; then \
    wget -q https://pjreddie.com/media/files/yolov3-tiny.weights -O /app/api/yolov3-tiny.weights; \
    fi

# Create directories for data persistence
RUN mkdir -p /app/recordings \
    /app/api/known_faces \
    /app/api/registered_photos

# Expose ports
# 8080 - API server
# 8000 - HTTPS web server (camera access)
# 8001 - HTTP web server (monitor/recordings)
EXPOSE 8080 8000 8001

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD python -c "import requests; requests.get('http://localhost:8080/api/v1/health')" || exit 1

# Run the application
CMD ["python", "start_dual_server.py"]