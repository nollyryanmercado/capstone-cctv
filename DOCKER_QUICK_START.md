# GuardianEye Docker - Quick Start Guide 🚀

Get your GuardianEye CCTV system running in Docker in 5 minutes!

---

## 📦 What You Get

- **Complete CCTV System** in a single container
- **Automatic SSL** certificate generation
- **Persistent Storage** for recordings and faces
- **Health Monitoring** built-in
- **Easy Updates** with Docker commands

---

## ⚡ Quick Start (3 Steps)

### 1. Install Docker

**Windows:**
- Download [Docker Desktop](https://www.docker.com/products/docker-desktop)
- Install and restart

**Linux:**
```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
```

**Mac:**
- Download [Docker Desktop for Mac](https://www.docker.com/products/docker-desktop)
- Install and start

### 2. Deploy GuardianEye

**Option A: Using Script (Recommended)**
```bash
# Linux/Mac
./docker-deploy.sh

# Windows (PowerShell)
bash docker-deploy.sh
```

**Option B: Manual Deployment**
```bash
# Create environment file
cp .env.example .env

# Edit .env and change AUTH_TOKEN
nano .env  # or use your editor

# Build and start
docker-compose build
docker-compose up -d

# Check status
docker-compose ps
```

### 3. Access the System

Open in your browser:
- **Camera**: https://localhost:8000/web/
- **Monitor**: http://localhost:8001/web/monitor.html
- **Recordings**: http://localhost:8001/web/recordings-manager.html

---

## 🎯 Common Commands

```bash
# View logs
docker-compose logs -f

# Stop system
docker-compose down

# Restart system
docker-compose restart

# Update system
git pull
docker-compose build
docker-compose up -d

# Backup data
docker-compose exec guardianeye-api tar -czf /tmp/backup.tar.gz /app/recordings
docker cp guardianeye-api:/tmp/backup.tar.gz ./backup.tar.gz
```

---

## 🔧 Configuration

### Change Server IP

Edit `config.json`:
```json
{
  "apiEndpoint": "http://YOUR_IP:8080",
  "cameraUrl": "https://YOUR_IP:8000/web/"
}
```

### Change Authentication Token

Edit `.env`:
```bash
AUTH_TOKEN=your-new-secure-token
```

Then restart:
```bash
docker-compose restart
```

---

## 📱 Mobile App Setup

Update mobile app `config.json`:
```json
{
  "apiEndpoint": "http://YOUR_DOCKER_HOST_IP:8080",
  "cameraUrl": "https://YOUR_DOCKER_HOST_IP:8000/web/",
  "authToken": "your-secret-token"
}
```

---

## 🐛 Troubleshooting

### Container Won't Start
```bash
# Check logs
docker-compose logs

# Check if ports are available
netstat -an | grep 8080
netstat -an | grep 8000
netstat -an | grep 8001
```

### Cannot Access Web Interface
```bash
# Check container is running
docker-compose ps

# Test from inside container
docker-compose exec guardianeye-api curl http://localhost:8080/api/v1/health

# Check firewall
# Windows: Allow ports 8000, 8001, 8080 in Windows Firewall
# Linux: sudo ufw allow 8000,8001,8080/tcp
```

### Detection Not Working
```bash
# Check YOLO weights
docker-compose exec guardianeye-api ls -lh /app/api/yolov3-tiny.weights

# Test detection
docker-compose exec guardianeye-api python test_detection_simple.py
```

---

## 🎉 Success Checklist

- [ ] Docker installed and running
- [ ] Container built successfully
- [ ] Services started (docker-compose ps shows "healthy")
- [ ] Can access camera page (https://localhost:8000/web/)
- [ ] Can access monitor (http://localhost:8001/web/monitor.html)
- [ ] Detection working (faces/objects detected)
- [ ] Recordings saving (check recordings folder)
- [ ] Mobile app connected (if using)

---

## 📚 More Information

- **Full Guide**: See `DOCKER_DEPLOYMENT.md`
- **Troubleshooting**: See `DETECTION_TROUBLESHOOTING.md`
- **Production**: Use `docker-compose.production.yml`

---

## 🆘 Need Help?

1. Check logs: `docker-compose logs -f`
2. Check health: `docker-compose ps`
3. Test API: `curl http://localhost:8080/api/v1/health`
4. Review documentation in `DOCKER_DEPLOYMENT.md`

---

*Quick start guide for GuardianEye Docker deployment*  
*Get running in 5 minutes!* 🚀