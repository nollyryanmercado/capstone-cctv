# Configuration System Summary 📋

## ✅ All Hardcoded URLs Removed

The GuardianEye system now uses a centralized configuration file (`config.json`) for all URLs and settings. No more hardcoded IP addresses or URLs in the code!

---

## 🎯 What Was Fixed

### Files Updated (11 total)

**Web Frontend (7 files):**
1. ✅ `web/monitor.html` - Main monitor page
2. ✅ `web/recordings-manager.html` - Recordings manager
3. ✅ `web/index.html` - Camera page
4. ✅ `web/monitor_webrtc.html` - WebRTC monitor
5. ✅ `web/camera_webrtc.html` - WebRTC camera
6. ✅ `web/camera_select.html` - Camera selector
7. ✅ `web/webrtc_monitor.html` - Alternative monitor

**Mobile App (2 files):**
8. ✅ `App.tsx` - Main app component
9. ✅ `components/WebRTCMonitorView.tsx` - Monitor view

**Configuration (2 files):**
10. ✅ `config.json` - Main configuration (localhost defaults)
11. ✅ `config.docker.json` - Docker deployment template

---

## 📝 Configuration File

### Location
```
/config.json  (root directory)
```

### Structure
```json
{
  "apiEndpoint": "http://localhost:8080",
  "cameraUrl": "https://localhost:8000/web/",
  "monitorUrl": "http://localhost:8001/web/monitor.html",
  "recordingsUrl": "http://localhost:8001/web/recordings-manager.html",
  "authToken": "your-secret-token",
  "frameRate": 5,
  "compressionQuality": 0.7,
  "recognitionEnabled": true,
  "requestTimeout": 5000,
  "maxRetries": 2,
  "muteCameraSound": true
}
```

---

## 🚀 Quick Configuration

### Option 1: Automatic (Recommended)

```bash
# Run configuration helper
./configure-urls.sh

# Follow prompts to:
# - Auto-detect your IP
# - Generate secure token
# - Update config.json
```

### Option 2: Manual

```bash
# Edit config.json
nano config.json

# Replace localhost with your IP
# Example: http://192.168.1.100:8080

# Save and restart
docker-compose restart
```

### Option 3: Environment-Specific

```bash
# Development (localhost)
cp config.json config.dev.json

# Production (your server)
cp config.docker.json config.json
nano config.json  # Update with your IPs

# Use appropriate config
ln -sf config.dev.json config.json    # Dev
ln -sf config.prod.json config.json   # Prod
```

---

## 🐳 Docker Integration

### Volume Mount

The `docker-compose.yml` mounts config.json as read-only:

```yaml
volumes:
  - ./config.json:/app/config.json:ro
```

### Update Configuration

```bash
# 1. Edit config.json on host
nano config.json

# 2. Restart container to reload
docker-compose restart

# 3. Verify new config
docker-compose logs | grep "Config loaded"
```

### Environment Variables

You can also use environment variables in Docker:

```yaml
environment:
  - API_ENDPOINT=http://your-server:8080
  - AUTH_TOKEN=${AUTH_TOKEN}
```

---

## 📱 Mobile App Configuration

### Update Mobile Config

```bash
# Copy config to mobile app directory
cp config.json ./config.json

# Or edit directly
nano config.json
```

### Mobile App Usage

```typescript
import config from './config.json';

// Automatically uses config values
const apiUrl = config.apiEndpoint;
const monitorUrl = config.monitorUrl;
```

---

## 🔧 Configuration Fields

| Field | Type | Purpose | Default |
|-------|------|---------|---------|
| `apiEndpoint` | string | Backend API URL | `http://localhost:8080` |
| `cameraUrl` | string | Camera page (HTTPS required) | `https://localhost:8000/web/` |
| `monitorUrl` | string | Monitor page URL | `http://localhost:8001/web/monitor.html` |
| `recordingsUrl` | string | Recordings manager URL | `http://localhost:8001/web/recordings-manager.html` |
| `authToken` | string | Authentication token | `your-secret-token` |
| `frameRate` | number | Video frame rate (fps) | `5` |
| `compressionQuality` | number | JPEG quality (0-1) | `0.7` |
| `recognitionEnabled` | boolean | Enable face recognition | `true` |
| `requestTimeout` | number | API timeout (milliseconds) | `5000` |
| `maxRetries` | number | Max retry attempts | `2` |
| `muteCameraSound` | boolean | Mute camera shutter sound | `true` |

---

## 🌐 Deployment Scenarios

### 1. Local Development (Default)

```json
{
  "apiEndpoint": "http://localhost:8080",
  "cameraUrl": "https://localhost:8000/web/"
}
```

**Use Case:** Testing on your development machine

### 2. Local Network

```json
{
  "apiEndpoint": "http://192.168.1.100:8080",
  "cameraUrl": "https://192.168.1.100:8000/web/"
}
```

**Use Case:** Access from other devices on same network

### 3. Docker Container

```json
{
  "apiEndpoint": "http://your-server-ip:8080",
  "cameraUrl": "https://your-server-ip:8000/web/"
}
```

**Use Case:** Docker deployment on server

### 4. Production with Domain

```json
{
  "apiEndpoint": "https://api.yourdomain.com",
  "cameraUrl": "https://camera.yourdomain.com/web/",
  "monitorUrl": "https://monitor.yourdomain.com/web/monitor.html"
}
```

**Use Case:** Production deployment with custom domain

---

## ✅ Verification Checklist

### After Configuration

- [ ] `config.json` exists in root directory
- [ ] All URLs updated with correct IP/domain
- [ ] `authToken` changed from default
- [ ] JSON syntax is valid
- [ ] File permissions are correct (readable)

### Testing

- [ ] Browser can load config: `http://localhost:8001/config.json`
- [ ] Monitor page loads: `http://YOUR_IP:8001/web/monitor.html`
- [ ] Console shows: "Config loaded: {apiEndpoint: ...}"
- [ ] API health check works: `http://YOUR_IP:8080/api/v1/health`
- [ ] Mobile app connects successfully

### Docker Specific

- [ ] Config mounted in container: `docker-compose exec guardianeye-api cat /app/config.json`
- [ ] Container can read config
- [ ] Restart applies new config
- [ ] Logs show config loaded

---

## 🐛 Troubleshooting

### Config Not Loading

```bash
# Check file exists
ls -la config.json

# Validate JSON
python -m json.tool config.json

# Check web server serves it
curl http://localhost:8001/config.json

# Check browser console
# Should see: "Config loaded: ..."
```

### Wrong URLs Still Used

```bash
# Clear browser cache
# Ctrl+Shift+Delete

# Hard refresh
# Ctrl+F5

# Restart Docker
docker-compose restart

# Check config was actually updated
cat config.json | grep apiEndpoint
```

### Mobile App Issues

```bash
# Verify mobile config
cat config.json

# Rebuild app
npx expo start --clear

# Check import works
# Should not show errors in console
```

---

## 📚 Related Documentation

- **Full Details**: `HARDCODED_URLS_FIXED.md`
- **Docker Guide**: `DOCKER_DEPLOYMENT.md`
- **Quick Start**: `DOCKER_QUICK_START.md`
- **Helper Script**: `configure-urls.sh`

---

## 🎉 Benefits

### Development
- ✅ Easy local testing with localhost
- ✅ No code changes for different environments
- ✅ Fallback values prevent errors

### Deployment
- ✅ Single file to configure
- ✅ Docker-ready with volume mounts
- ✅ Works on any network/server

### Maintenance
- ✅ Centralized configuration
- ✅ Version controlled
- ✅ Easy rollback

### Security
- ✅ No hardcoded credentials
- ✅ Environment-specific tokens
- ✅ Secrets management compatible

---

## 🚀 Next Steps

1. **Configure URLs**: Run `./configure-urls.sh` or edit `config.json`
2. **Update Token**: Change `authToken` to secure value
3. **Test Locally**: Access `http://localhost:8001/web/monitor.html`
4. **Deploy**: Use Docker with updated config
5. **Mobile App**: Copy config to mobile app directory

---

**The system is now fully configurable and ready for deployment anywhere!** 🎉

---

*Configuration system completed: April 26, 2026*  
*Zero hardcoded URLs - fully Docker-ready*