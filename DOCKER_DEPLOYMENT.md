# GuardianEye Docker Deployment Guide 🐳

Complete guide for deploying the GuardianEye CCTV system using Docker.

---

## 📋 Prerequisites

### Required Software
- **Docker**: Version 20.10 or higher
- **Docker Compose**: Version 2.0 or higher
- **Git**: For cloning the repository

### System Requirements
- **CPU**: 2+ cores recommended
- **RAM**: 2GB minimum, 4GB recommended
- **Storage**: 10GB+ for recordings
- **Network**: Open ports 8000, 8001, 8080

---

## 🚀 Quick Start

### 1. Clone Repository
```bash
git clone <your-repo-url>
cd mobile
```

### 2. Configure Environment
```bash
# Copy example environment file
cp .env.example .env

# Edit with your settings
nano .env  # or use your preferred editor
```

**Important**: Change `AUTH_TOKEN` to a secure random string!

### 3. Build and Start
```bash
# Build the Docker image
docker-compose build

# Start the services
docker-compose up -d

# Check logs
docker-compose logs -f
```

### 4. Access the System
- **Camera Page**: https://localhost:8000/web/
- **Monitor**: http://localhost:8001/web/monitor.html
- **Recordings**: http://localhost:8001/web/recordings-manager.html
- **API Health**: http://localhost:8080/api/v1/health

---

## 📦 Docker Architecture

### Container Structure
```
guardianeye-api
├── API Server (Port 8080)
├── HTTPS Web Server (Port 8000)
└── HTTP Web Server (Port 8001)
```

### Volume Mappings
```
Host                          → Container
./recordings                  → /app/recordings
./api/known_faces             → /app/api/known_faces
./api/registered_photos       → /app/api/registered_photos
./cert.pem                    → /app/cert.pem
./key.pem                     → /app/key.pem
./config.json                 → /app/config.json
./logs                        → /app/logs
```

### Network Ports
| Port | Protocol | Purpose |
|------|----------|---------|
| 8080 | HTTP | API Backend |
| 8000 | HTTPS | Camera Access (requires HTTPS) |
| 8001 | HTTP | Monitor & Recordings |

---

## 🔧 Configuration

### Environment Variables

Edit `.env` file:

```bash
# Authentication (REQUIRED - change this!)
AUTH_TOKEN=your-secure-random-token-here

# Logging
LOG_LEVEL=INFO  # DEBUG, INFO, WARNING, ERROR

# Optional: External URLs for mobile app
EXTERNAL_API_URL=http://your-server-ip:8080
EXTERNAL_CAMERA_URL=https://your-server-ip:8000/web/
```

### Application Configuration

Edit `config.json`:

```json
{
  "apiEndpoint": "http://your-server-ip:8080",
  "cameraUrl": "https://your-server-ip:8000/web/",
  "monitorUrl": "https://your-server-ip:8000/web/monitor.html",
  "recordingsUrl": "http://your-server-ip:8001/web/recordings-manager.html",
  "authToken": "your-secret-token"
}
```

---

## 🛠️ Docker Commands

### Basic Operations

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# Restart services
docker-compose restart

# View logs
docker-compose logs -f

# View logs for specific service
docker-compose logs -f guardianeye-api
```

### Build & Update

```bash
# Rebuild image after code changes
docker-compose build --no-cache

# Pull latest changes and rebuild
git pull
docker-compose down
docker-compose build
docker-compose up -d
```

### Maintenance

```bash
# Check container status
docker-compose ps

# Check resource usage
docker stats guardianeye-api

# Execute command in container
docker-compose exec guardianeye-api bash

# View container details
docker inspect guardianeye-api
```

### Data Management

```bash
# Backup recordings
docker-compose exec guardianeye-api tar -czf /tmp/recordings-backup.tar.gz /app/recordings
docker cp guardianeye-api:/tmp/recordings-backup.tar.gz ./backups/

# Backup known faces
docker-compose exec guardianeye-api tar -czf /tmp/faces-backup.tar.gz /app/api/known_faces
docker cp guardianeye-api:/tmp/faces-backup.tar.gz ./backups/

# Restore recordings
docker cp ./backups/recordings-backup.tar.gz guardianeye-api:/tmp/
docker-compose exec guardianeye-api tar -xzf /tmp/recordings-backup.tar.gz -C /
```

---

## 🌐 Network Configuration

### Local Network Access

**Find your server IP:**
```bash
# Linux/Mac
ip addr show | grep inet

# Windows (PowerShell)
ipconfig | findstr IPv4
```

**Update config.json with your IP:**
```json
{
  "apiEndpoint": "http://192.168.1.100:8080",
  "cameraUrl": "https://192.168.1.100:8000/web/"
}
```

### Firewall Configuration

**Linux (UFW):**
```bash
sudo ufw allow 8080/tcp
sudo ufw allow 8000/tcp
sudo ufw allow 8001/tcp
```

**Windows Firewall:**
```powershell
New-NetFirewallRule -DisplayName "GuardianEye API" -Direction Inbound -LocalPort 8080 -Protocol TCP -Action Allow
New-NetFirewallRule -DisplayName "GuardianEye HTTPS" -Direction Inbound -LocalPort 8000 -Protocol TCP -Action Allow
New-NetFirewallRule -DisplayName "GuardianEye HTTP" -Direction Inbound -LocalPort 8001 -Protocol TCP -Action Allow
```

### Reverse Proxy (Optional)

**Nginx Configuration:**
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location /api/ {
        proxy_pass http://localhost:8080/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    location / {
        proxy_pass http://localhost:8001/;
        proxy_set_header Host $host;
    }
}
```

---

## 🔒 Security Best Practices

### 1. Change Default Token
```bash
# Generate secure random token
openssl rand -hex 32

# Update .env file
AUTH_TOKEN=<generated-token>
```

### 2. Use Custom SSL Certificates

**Replace self-signed certificates:**
```bash
# Copy your certificates
cp /path/to/your/cert.pem ./cert.pem
cp /path/to/your/key.pem ./key.pem

# Restart container
docker-compose restart
```

### 3. Limit Network Exposure

**Only expose necessary ports:**
```yaml
# docker-compose.yml
ports:
  - "127.0.0.1:8080:8080"  # Only localhost
  - "0.0.0.0:8000:8000"    # Public (for camera)
  - "0.0.0.0:8001:8001"    # Public (for monitor)
```

### 4. Regular Updates
```bash
# Update base image
docker-compose pull
docker-compose up -d
```

---

## 📊 Monitoring & Logs

### View Logs
```bash
# All logs
docker-compose logs -f

# Last 100 lines
docker-compose logs --tail=100

# Specific time range
docker-compose logs --since 1h

# Save logs to file
docker-compose logs > guardianeye.log
```

### Health Checks
```bash
# Check container health
docker-compose ps

# Manual health check
curl http://localhost:8080/api/v1/health

# Check from inside container
docker-compose exec guardianeye-api curl http://localhost:8080/api/v1/health
```

### Resource Monitoring
```bash
# Real-time stats
docker stats guardianeye-api

# Disk usage
docker system df

# Container details
docker inspect guardianeye-api | grep -A 10 "Memory"
```

---

## 🐛 Troubleshooting

### Container Won't Start

**Check logs:**
```bash
docker-compose logs guardianeye-api
```

**Common issues:**
- Port already in use: Change ports in docker-compose.yml
- Permission denied: Check volume permissions
- Out of memory: Increase Docker memory limit

### Cannot Access Web Interface

**Check container is running:**
```bash
docker-compose ps
```

**Test connectivity:**
```bash
curl http://localhost:8080/api/v1/health
curl http://localhost:8001/web/monitor.html
```

**Check firewall:**
```bash
# Linux
sudo ufw status

# Windows
netsh advfirewall show allprofiles
```

### Detection Not Working

**Check YOLO weights:**
```bash
docker-compose exec guardianeye-api ls -lh /app/api/yolov3-tiny.weights
```

**Check processor initialization:**
```bash
docker-compose logs guardianeye-api | grep YOLO
```

**Test detection:**
```bash
docker-compose exec guardianeye-api python test_detection_simple.py
```

### Recordings Not Saving

**Check volume mount:**
```bash
docker-compose exec guardianeye-api ls -la /app/recordings
```

**Check permissions:**
```bash
docker-compose exec guardianeye-api touch /app/recordings/test.txt
```

**Check disk space:**
```bash
df -h
docker system df
```

---

## 🚀 Production Deployment

### 1. Use Docker Swarm or Kubernetes

**Docker Swarm:**
```bash
docker swarm init
docker stack deploy -c docker-compose.yml guardianeye
```

**Kubernetes:**
```bash
# Convert docker-compose to k8s
kompose convert

# Deploy
kubectl apply -f guardianeye-deployment.yaml
```

### 2. Set Up Persistent Storage

**Use named volumes:**
```yaml
volumes:
  recordings:
    driver: local
    driver_opts:
      type: none
      o: bind
      device: /mnt/storage/recordings
```

### 3. Configure Auto-Restart

**Already configured in docker-compose.yml:**
```yaml
restart: unless-stopped
```

### 4. Set Up Monitoring

**Prometheus + Grafana:**
```bash
# Add to docker-compose.yml
prometheus:
  image: prom/prometheus
  volumes:
    - ./prometheus.yml:/etc/prometheus/prometheus.yml

grafana:
  image: grafana/grafana
  ports:
    - "3000:3000"
```

### 5. Implement Backup Strategy

**Automated backups:**
```bash
#!/bin/bash
# backup.sh
DATE=$(date +%Y%m%d_%H%M%S)
docker-compose exec guardianeye-api tar -czf /tmp/backup-$DATE.tar.gz /app/recordings /app/api/known_faces
docker cp guardianeye-api:/tmp/backup-$DATE.tar.gz /backups/
```

**Cron job:**
```bash
# Run daily at 2 AM
0 2 * * * /path/to/backup.sh
```

---

## 📱 Mobile App Configuration

Update mobile app `config.json` with Docker server URLs:

```json
{
  "apiEndpoint": "http://your-docker-host:8080",
  "cameraUrl": "https://your-docker-host:8000/web/",
  "monitorUrl": "https://your-docker-host:8000/web/monitor.html",
  "recordingsUrl": "http://your-docker-host:8001/web/recordings-manager.html",
  "authToken": "your-secret-token"
}
```

---

## 🎯 Performance Tuning

### Resource Limits

**Adjust in docker-compose.yml:**
```yaml
deploy:
  resources:
    limits:
      cpus: '4.0'      # Increase for better performance
      memory: 4G       # Increase for more recordings
    reservations:
      cpus: '2.0'
      memory: 2G
```

### Optimize Image Size

**Multi-stage build already implemented in Dockerfile**

**Further optimization:**
```dockerfile
# Use alpine base (smaller)
FROM python:3.11-alpine

# Remove unnecessary packages after install
RUN apk add --no-cache --virtual .build-deps gcc musl-dev \
    && pip install -r requirements.txt \
    && apk del .build-deps
```

---

## ✅ Deployment Checklist

- [ ] Docker and Docker Compose installed
- [ ] `.env` file configured with secure token
- [ ] `config.json` updated with server IP
- [ ] Firewall ports opened (8000, 8001, 8080)
- [ ] SSL certificates generated or provided
- [ ] Storage volumes configured
- [ ] Container built successfully
- [ ] Services started and healthy
- [ ] Web interfaces accessible
- [ ] Detection system working
- [ ] Recordings saving correctly
- [ ] Mobile app connected
- [ ] Backup strategy implemented
- [ ] Monitoring configured

---

## 🎉 Success!

Your GuardianEye CCTV system is now running in Docker!

**Access URLs:**
- 📹 Camera: https://your-server:8000/web/
- 📺 Monitor: http://your-server:8001/web/monitor.html
- 📁 Recordings: http://your-server:8001/web/recordings-manager.html
- 🔧 API Health: http://your-server:8080/api/v1/health

**Next Steps:**
1. Register faces for recognition
2. Configure auto-recording settings
3. Test mobile app connectivity
4. Set up automated backups
5. Configure monitoring alerts

---

*Docker deployment guide for GuardianEye CCTV System*  
*Last updated: April 26, 2026*