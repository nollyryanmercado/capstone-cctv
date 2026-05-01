#!/bin/bash
# Prepare GuardianEye Repository for Commit
# Creates a clean repo structure with only necessary files

set -e

echo "=========================================="
echo "GuardianEye - Repository Preparation"
echo "=========================================="
echo ""

# Create clean repo directory
REPO_DIR="guardianeye-repo"

if [ -d "$REPO_DIR" ]; then
    echo "⚠️  Directory $REPO_DIR already exists"
    read -p "Remove and recreate? (y/n): " confirm
    if [ "$confirm" = "y" ] || [ "$confirm" = "Y" ]; then
        rm -rf "$REPO_DIR"
    else
        echo "Aborted."
        exit 1
    fi
fi

echo "Creating repository structure..."
mkdir -p "$REPO_DIR"

# Create directory structure
mkdir -p "$REPO_DIR/api/routes"
mkdir -p "$REPO_DIR/api/services"
mkdir -p "$REPO_DIR/api/models"
mkdir -p "$REPO_DIR/api/middleware"
mkdir -p "$REPO_DIR/api/known_faces"
mkdir -p "$REPO_DIR/api/registered_photos"
mkdir -p "$REPO_DIR/web"
mkdir -p "$REPO_DIR/components"
mkdir -p "$REPO_DIR/screens"
mkdir -p "$REPO_DIR/services"
mkdir -p "$REPO_DIR/assets"
mkdir -p "$REPO_DIR/recordings"
mkdir -p "$REPO_DIR/docs"

echo "✅ Directory structure created"

# Copy API files
echo "Copying API files..."
cp api/main.py "$REPO_DIR/api/"
cp api/requirements.txt "$REPO_DIR/api/"
cp api/yolov3-tiny.cfg "$REPO_DIR/api/"
cp api/download_yolo.py "$REPO_DIR/api/"
cp api/__init__.py "$REPO_DIR/api/"

# Copy API routes
cp api/routes/*.py "$REPO_DIR/api/routes/" 2>/dev/null || true

# Copy API services
cp api/services/*.py "$REPO_DIR/api/services/" 2>/dev/null || true

# Copy API models
cp api/models/*.py "$REPO_DIR/api/models/" 2>/dev/null || true

# Copy API middleware
cp api/middleware/*.py "$REPO_DIR/api/middleware/" 2>/dev/null || true

# Copy known_faces metadata
cp api/known_faces/metadata.json "$REPO_DIR/api/known_faces/" 2>/dev/null || true

echo "✅ API files copied"

# Copy web files
echo "Copying web files..."
cp web/*.html "$REPO_DIR/web/" 2>/dev/null || true

echo "✅ Web files copied"

# Copy mobile app files
echo "Copying mobile app files..."
cp App.tsx "$REPO_DIR/"
cp app.json "$REPO_DIR/"
cp app.config.js "$REPO_DIR/"
cp babel.config.js "$REPO_DIR/"
cp package.json "$REPO_DIR/" 2>/dev/null || true
cp tsconfig.json "$REPO_DIR/" 2>/dev/null || true
cp .prettierrc.js "$REPO_DIR/" 2>/dev/null || true

# Copy components
cp components/*.tsx "$REPO_DIR/components/" 2>/dev/null || true
cp components/*.ts "$REPO_DIR/components/" 2>/dev/null || true

# Copy screens
cp screens/*.tsx "$REPO_DIR/screens/" 2>/dev/null || true
cp screens/*.ts "$REPO_DIR/screens/" 2>/dev/null || true

# Copy services
cp services/*.ts "$REPO_DIR/services/" 2>/dev/null || true
cp services/*.tsx "$REPO_DIR/services/" 2>/dev/null || true

# Copy assets
cp -r assets/* "$REPO_DIR/assets/" 2>/dev/null || true

echo "✅ Mobile app files copied"

# Copy configuration files
echo "Copying configuration files..."
cp config.json "$REPO_DIR/"
cp config.docker.json "$REPO_DIR/"
cp .env.example "$REPO_DIR/"
cp .gitignore "$REPO_DIR/"

echo "✅ Configuration files copied"

# Copy Docker files
echo "Copying Docker files..."
cp Dockerfile "$REPO_DIR/"
cp Dockerfile.production "$REPO_DIR/"
cp docker-compose.yml "$REPO_DIR/"
cp docker-compose.production.yml "$REPO_DIR/"
cp .dockerignore "$REPO_DIR/"
cp docker-entrypoint.sh "$REPO_DIR/"

echo "✅ Docker files copied"

# Copy scripts
echo "Copying scripts..."
cp start_dual_server.py "$REPO_DIR/"
cp docker-deploy.sh "$REPO_DIR/"
cp configure-urls.sh "$REPO_DIR/"

echo "✅ Scripts copied"

# Copy documentation
echo "Copying documentation..."
cp README.md "$REPO_DIR/" 2>/dev/null || echo "# GuardianEye CCTV System" > "$REPO_DIR/README.md"
cp LICENSE "$REPO_DIR/" 2>/dev/null || true

# Copy all markdown documentation
cp *.md "$REPO_DIR/docs/" 2>/dev/null || true

echo "✅ Documentation copied"

# Create recordings metadata placeholder
if [ ! -f "$REPO_DIR/README.md" ]; then
    echo "Creating README.md..."
    cat > "$REPO_DIR/README.md" << 'EOF'
# GuardianEye CCTV System 👁️

AI-powered surveillance system with real-time face recognition, object detection, and automatic recording.

## Features

- 🎥 **Real-time Video Streaming** - WebRTC-based low-latency streaming
- 👤 **Face Recognition** - Identify authorized persons automatically
- 🎯 **Object Detection** - YOLO-based person and object tracking
- 📹 **Auto Recording** - Automatic recording when persons detected
- 📱 **Mobile App** - React Native app for iOS and Android
- 🐳 **Docker Ready** - Easy deployment with Docker

## Quick Start

### Using Docker (Recommended)

```bash
# 1. Clone repository
git clone <your-repo-url>
cd guardianeye-repo

# 2. Configure
./configure-urls.sh

# 3. Deploy
docker-compose up -d

# 4. Access
# Camera: https://localhost:8000/web/
# Monitor: http://localhost:8001/web/monitor.html
```

### Manual Setup

See [DOCKER_DEPLOYMENT.md](docs/DOCKER_DEPLOYMENT.md) for detailed instructions.

## Documentation

- [Docker Deployment Guide](docs/DOCKER_DEPLOYMENT.md)
- [Quick Start Guide](docs/DOCKER_QUICK_START.md)
- [Configuration Guide](docs/CONFIGURATION_SUMMARY.md)
- [Troubleshooting](docs/DETECTION_TROUBLESHOOTING.md)

## Requirements

- Docker 20.10+
- Docker Compose 2.0+
- 2GB RAM minimum
- 10GB storage for recordings

## License

See [LICENSE](LICENSE) file for details.

## Support

For issues and questions, please open an issue on GitHub.
EOF
    echo "✅ README.md created"
fi

# Create recordings metadata placeholder
echo '{"recordings": []}' > "$REPO_DIR/recordings/metadata.json"
cp recordings/.gitkeep "$REPO_DIR/recordings/"

# Create known_faces metadata placeholder
echo '{}' > "$REPO_DIR/api/known_faces/metadata.json"
cp api/known_faces/.gitkeep "$REPO_DIR/api/known_faces/"

# Create registered_photos placeholder
cp api/registered_photos/.gitkeep "$REPO_DIR/api/registered_photos/"

# Create logs directory
cp logs/.gitkeep "$REPO_DIR/logs/" 2>/dev/null || echo "# Log directory" > "$REPO_DIR/logs/.gitkeep"

# Make scripts executable
chmod +x "$REPO_DIR/docker-deploy.sh" 2>/dev/null || true
chmod +x "$REPO_DIR/configure-urls.sh" 2>/dev/null || true
chmod +x "$REPO_DIR/docker-entrypoint.sh" 2>/dev/null || true

echo ""
echo "=========================================="
echo "✅ Repository Preparation Complete!"
echo "=========================================="
echo ""
echo "Repository created in: $REPO_DIR/"
echo ""
echo "Next steps:"
echo "  1. cd $REPO_DIR"
echo "  2. git init"
echo "  3. git add ."
echo "  4. git commit -m 'Initial commit: GuardianEye CCTV System'"
echo "  5. git remote add origin <your-repo-url>"
echo "  6. git push -u origin main"
echo ""
echo "Files included:"
echo "  ✅ API backend (Python/FastAPI)"
echo "  ✅ Web frontend (HTML/JavaScript)"
echo "  ✅ Mobile app (React Native)"
echo "  ✅ Docker configuration"
echo "  ✅ Documentation"
echo "  ✅ Configuration files"
echo ""
echo "Files excluded:"
echo "  ❌ YOLO weights (download with api/download_yolo.py)"
echo "  ❌ Registered photos"
echo "  ❌ Recordings"
echo "  ❌ SSL certificates"
echo "  ❌ Python cache"
echo "  ❌ Node modules"
echo ""
echo "=========================================="