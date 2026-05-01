# GuardianEye Repository Preparation Script (PowerShell)
# Creates a clean repo structure with only necessary files

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "GuardianEye - Repository Preparation" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Create clean repo directory
$REPO_DIR = "guardianeye-repo"

if (Test-Path $REPO_DIR) {
    Write-Host "⚠️  Directory $REPO_DIR already exists" -ForegroundColor Yellow
    $confirm = Read-Host "Remove and recreate? (y/n)"
    if ($confirm -eq "y" -or $confirm -eq "Y") {
        Remove-Item -Recurse -Force $REPO_DIR
    } else {
        Write-Host "Aborted." -ForegroundColor Red
        exit 1
    }
}

Write-Host "Creating repository structure..." -ForegroundColor Green

# Create directory structure
New-Item -ItemType Directory -Force -Path "$REPO_DIR/api/routes" | Out-Null
New-Item -ItemType Directory -Force -Path "$REPO_DIR/api/services" | Out-Null
New-Item -ItemType Directory -Force -Path "$REPO_DIR/api/models" | Out-Null
New-Item -ItemType Directory -Force -Path "$REPO_DIR/api/middleware" | Out-Null
New-Item -ItemType Directory -Force -Path "$REPO_DIR/api/known_faces" | Out-Null
New-Item -ItemType Directory -Force -Path "$REPO_DIR/api/registered_photos" | Out-Null
New-Item -ItemType Directory -Force -Path "$REPO_DIR/web" | Out-Null
New-Item -ItemType Directory -Force -Path "$REPO_DIR/components" | Out-Null
New-Item -ItemType Directory -Force -Path "$REPO_DIR/screens" | Out-Null
New-Item -ItemType Directory -Force -Path "$REPO_DIR/services" | Out-Null
New-Item -ItemType Directory -Force -Path "$REPO_DIR/assets" | Out-Null
New-Item -ItemType Directory -Force -Path "$REPO_DIR/recordings" | Out-Null
New-Item -ItemType Directory -Force -Path "$REPO_DIR/logs" | Out-Null
New-Item -ItemType Directory -Force -Path "$REPO_DIR/docs" | Out-Null

Write-Host "✅ Directory structure created" -ForegroundColor Green

# Copy API files
Write-Host "Copying API files..." -ForegroundColor Yellow
Copy-Item "api/main.py" "$REPO_DIR/api/" -ErrorAction SilentlyContinue
Copy-Item "api/requirements.txt" "$REPO_DIR/api/" -ErrorAction SilentlyContinue
Copy-Item "api/yolov3-tiny.cfg" "$REPO_DIR/api/" -ErrorAction SilentlyContinue
Copy-Item "api/download_yolo.py" "$REPO_DIR/api/" -ErrorAction SilentlyContinue
Copy-Item "api/__init__.py" "$REPO_DIR/api/" -ErrorAction SilentlyContinue

# Copy API routes
Copy-Item "api/routes/*.py" "$REPO_DIR/api/routes/" -ErrorAction SilentlyContinue

# Copy API services
Copy-Item "api/services/*.py" "$REPO_DIR/api/services/" -ErrorAction SilentlyContinue

# Copy API models
Copy-Item "api/models/*.py" "$REPO_DIR/api/models/" -ErrorAction SilentlyContinue

# Copy API middleware
Copy-Item "api/middleware/*.py" "$REPO_DIR/api/middleware/" -ErrorAction SilentlyContinue

Write-Host "✅ API files copied" -ForegroundColor Green

# Copy web files
Write-Host "Copying web files..." -ForegroundColor Yellow
Copy-Item "web/*.html" "$REPO_DIR/web/" -ErrorAction SilentlyContinue

Write-Host "✅ Web files copied" -ForegroundColor Green

# Copy mobile app files
Write-Host "Copying mobile app files..." -ForegroundColor Yellow
Copy-Item "App.tsx" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item "app.json" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item "app.config.js" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item "babel.config.js" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item "package.json" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item "tsconfig.json" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item ".prettierrc.js" "$REPO_DIR/" -ErrorAction SilentlyContinue

# Copy components
Copy-Item "components/*.tsx" "$REPO_DIR/components/" -ErrorAction SilentlyContinue
Copy-Item "components/*.ts" "$REPO_DIR/components/" -ErrorAction SilentlyContinue

# Copy screens
Copy-Item "screens/*.tsx" "$REPO_DIR/screens/" -ErrorAction SilentlyContinue
Copy-Item "screens/*.ts" "$REPO_DIR/screens/" -ErrorAction SilentlyContinue

# Copy services
Copy-Item "services/*.ts" "$REPO_DIR/services/" -ErrorAction SilentlyContinue
Copy-Item "services/*.tsx" "$REPO_DIR/services/" -ErrorAction SilentlyContinue

# Copy assets
Copy-Item "assets/*" "$REPO_DIR/assets/" -Recurse -ErrorAction SilentlyContinue

Write-Host "✅ Mobile app files copied" -ForegroundColor Green

# Copy configuration files
Write-Host "Copying configuration files..." -ForegroundColor Yellow
Copy-Item "config.json" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item "config.docker.json" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item ".env.example" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item ".gitignore" "$REPO_DIR/" -ErrorAction SilentlyContinue

Write-Host "✅ Configuration files copied" -ForegroundColor Green

# Copy Docker files
Write-Host "Copying Docker files..." -ForegroundColor Yellow
Copy-Item "Dockerfile" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item "Dockerfile.production" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item "docker-compose.yml" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item "docker-compose.production.yml" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item ".dockerignore" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item "docker-entrypoint.sh" "$REPO_DIR/" -ErrorAction SilentlyContinue

Write-Host "✅ Docker files copied" -ForegroundColor Green

# Copy scripts
Write-Host "Copying scripts..." -ForegroundColor Yellow
Copy-Item "start_dual_server.py" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item "docker-deploy.sh" "$REPO_DIR/" -ErrorAction SilentlyContinue
Copy-Item "configure-urls.sh" "$REPO_DIR/" -ErrorAction SilentlyContinue

Write-Host "✅ Scripts copied" -ForegroundColor Green

# Copy documentation
Write-Host "Copying documentation..." -ForegroundColor Yellow
if (Test-Path "README.md") {
    Copy-Item "README.md" "$REPO_DIR/" -ErrorAction SilentlyContinue
} else {
    @"
# GuardianEye CCTV System

AI-powered surveillance system with real-time face recognition, object detection, and automatic recording.

## Quick Start

See [DOCKER_DEPLOYMENT.md](docs/DOCKER_DEPLOYMENT.md) for deployment instructions.
"@ | Out-File -FilePath "$REPO_DIR/README.md" -Encoding UTF8
}

# Copy all markdown documentation
Copy-Item "*.md" "$REPO_DIR/docs/" -ErrorAction SilentlyContinue

Write-Host "✅ Documentation copied" -ForegroundColor Green

# Create placeholder files
Write-Host "Creating placeholder files..." -ForegroundColor Yellow

# Recordings
'{"recordings": []}' | Out-File -FilePath "$REPO_DIR/recordings/metadata.json" -Encoding UTF8
Copy-Item "recordings/.gitkeep" "$REPO_DIR/recordings/" -ErrorAction SilentlyContinue

# Known faces
'{}' | Out-File -FilePath "$REPO_DIR/api/known_faces/metadata.json" -Encoding UTF8
Copy-Item "api/known_faces/.gitkeep" "$REPO_DIR/api/known_faces/" -ErrorAction SilentlyContinue

# Registered photos
Copy-Item "api/registered_photos/.gitkeep" "$REPO_DIR/api/registered_photos/" -ErrorAction SilentlyContinue

# Logs
Copy-Item "logs/.gitkeep" "$REPO_DIR/logs/" -ErrorAction SilentlyContinue

Write-Host "✅ Placeholder files created" -ForegroundColor Green

Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "✅ Repository Preparation Complete!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Repository created in: $REPO_DIR/" -ForegroundColor White
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. cd $REPO_DIR" -ForegroundColor White
Write-Host "  2. git init" -ForegroundColor White
Write-Host "  3. git add ." -ForegroundColor White
Write-Host "  4. git commit -m 'Initial commit: GuardianEye CCTV System'" -ForegroundColor White
Write-Host "  5. git remote add origin <your-repo-url>" -ForegroundColor White
Write-Host "  6. git push -u origin main" -ForegroundColor White
Write-Host ""
Write-Host "Files included:" -ForegroundColor Yellow
Write-Host "  ✅ API backend (Python/FastAPI)" -ForegroundColor Green
Write-Host "  ✅ Web frontend (HTML/JavaScript)" -ForegroundColor Green
Write-Host "  ✅ Mobile app (React Native)" -ForegroundColor Green
Write-Host "  ✅ Docker configuration" -ForegroundColor Green
Write-Host "  ✅ Documentation" -ForegroundColor Green
Write-Host "  ✅ Configuration files" -ForegroundColor Green
Write-Host "  ✅ .gitignore" -ForegroundColor Green
Write-Host ""
Write-Host "Files excluded:" -ForegroundColor Yellow
Write-Host "  ❌ YOLO weights (download with api/download_yolo.py)" -ForegroundColor Red
Write-Host "  ❌ Registered photos" -ForegroundColor Red
Write-Host "  ❌ Recordings" -ForegroundColor Red
Write-Host "  ❌ SSL certificates" -ForegroundColor Red
Write-Host "  ❌ Python cache" -ForegroundColor Red
Write-Host "  ❌ Node modules" -ForegroundColor Red
Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan