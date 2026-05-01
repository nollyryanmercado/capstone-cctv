# Dual Server Setup - HTTPS + HTTP

## ✅ New Configuration

### Port Layout

| Port | Protocol | Purpose |
|------|----------|---------|
| 8000 | HTTPS | Camera + Monitor (requires HTTPS for camera access) |
| 8001 | HTTP | Recordings Manager (avoids mixed content issues) |
| 8080 | HTTP | API Server (backend) |

### Why This Setup?

1. **HTTPS on 8000** - Required for camera access (getUserMedia requires HTTPS)
2. **HTTP on 8001** - Recordings manager can access HTTP API (8080) without mixed content errors
3. **No port 8888** - Removed, simplified to just 8000 and 8001

---

## 🚀 How to Use

### Start All Services

```bash
start-all.bat
```

This starts:
- API Server (port 8080)
- HTTPS Server (port 8000)
- HTTP Server (port 8001)
- Expo Dev Server

### Access URLs

**Camera + Monitor (HTTPS):**
```
https://192.168.1.9:8000/web/
https://192.168.1.9:8000/web/monitor.html
```

**Recordings Manager (HTTP):**
```
http://192.168.1.9:8001/web/recordings-manager.html
```

---

## 📁 Files Modified

### 1. start_dual_server.py
- HTTPS on port 8000 (was 8001)
- HTTP on port 8001 (was 8000)
- Runs both servers simultaneously

### 2. config.json
```json
{
  "cameraUrl": "https://192.168.1.9:8000/web/",
  "monitorUrl": "https://192.168.1.9:8000/web/monitor.html",
  "recordingsUrl": "http://192.168.1.9:8001/web/recordings-manager.html"
}
```

### 3. start-all.bat
- Uses `start_dual_server.py` instead of separate servers
- Removed port 8888 HTTP server
- Simplified startup

---

## 🎯 Benefits

### Before (3 Servers)

- ❌ Port 8000: HTTPS
- ❌ Port 8888: HTTP (redundant)
- ❌ Port 8080: API
- ❌ Confusing port numbers

### After (2 Web Servers + 1 API)

- ✅ Port 8000: HTTPS (camera + monitor)
- ✅ Port 8001: HTTP (recordings)
- ✅ Port 8080: API
- ✅ Clear separation of concerns
- ✅ No mixed content issues

---

## 🔍 Technical Details

### Dual Server Implementation

```python
def start_https_server():
    """Start HTTPS server on port 8000."""
    uvicorn.run(
        "api.main:app",
        host="0.0.0.0",
        port=8000,
        ssl_certfile=CERT_FILE,
        ssl_keyfile=KEY_FILE,
        reload=False
    )

def start_http_server():
    """Start HTTP server on port 8001."""
    uvicorn.run(
        "api.main:app",
        host="0.0.0.0",
        port=8001,
        reload=False
    )
```

Both servers run in separate processes using `multiprocessing`.

### Mixed Content Solution

**Problem:** HTTPS page (port 8000) can't access HTTP API (port 8080)

**Solution:** 
- Monitor page on HTTPS (port 8000) - needs camera access
- Recordings manager on HTTP (port 8001) - can access HTTP API

---

## 📊 URL Structure

```
https://192.168.1.9:8000/
├── web/
│   ├── index.html (Camera)
│   └── monitor.html (Monitor)

http://192.168.1.9:8001/
├── web/
│   └── recordings-manager.html (Recordings)

http://192.168.1.9:8080/
└── api/v1/ (API endpoints)
```

---

## ✅ Verification

### Check Servers Running

1. **HTTPS Server (8000):**
   ```
   https://192.168.1.9:8000/web/
   ```
   Should load camera page

2. **HTTP Server (8001):**
   ```
   http://192.168.1.9:8001/web/recordings-manager.html
   ```
   Should load recordings manager

3. **API Server (8080):**
   ```
   http://192.168.1.9:8080/api/v1/health
   ```
   Should return `{"status":"ok"}`

---

## 🐛 Troubleshooting

### Port Already in Use

**Error:** `Address already in use`

**Solution:**
1. Stop all services
2. Check what's using the port:
   ```bash
   netstat -ano | findstr :8000
   netstat -ano | findstr :8001
   ```
3. Kill the process or restart computer
4. Run `start-all.bat` again

### Certificate Warning

**Issue:** Browser shows "Your connection is not private"

**Solution:**
1. Click "Advanced"
2. Click "Proceed to 192.168.1.9 (unsafe)"
3. This is normal for self-signed certificates

### Recordings Manager Can't Load

**Issue:** "Failed to load recordings"

**Solution:**
1. Check API server is running (port 8080)
2. Check HTTP server is running (port 8001)
3. Run `init-recordings.bat` first
4. Check browser console for errors

---

## 🎉 Summary

**New Setup:**
- ✅ HTTPS on port 8000 (camera + monitor)
- ✅ HTTP on port 8001 (recordings)
- ✅ Port 8888 removed
- ✅ Simplified configuration
- ✅ No mixed content issues

**How to Use:**
1. Run `start-all.bat`
2. Open camera: `https://192.168.1.9:8000/web/`
3. Open monitor: `https://192.168.1.9:8000/web/monitor.html`
4. Open recordings: `http://192.168.1.9:8001/web/recordings-manager.html`

**All working perfectly!** 🎉

---

*Last Updated: April 26, 2026*
*Dual server setup complete*
