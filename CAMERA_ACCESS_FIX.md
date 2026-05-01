# Camera Access Fix

## Problem
Browser blocks camera access when accessing via IP address (e.g., `http://192.168.1.9:8080`)

## Solution
Access the pages via **localhost** instead:

### ✅ Use These URLs:

**Camera Page:**
```
http://localhost:8080/web/camera.html
```

**Monitor Page:**
```
http://localhost:8080/web/p2p_monitor.html
```

### ❌ Don't Use:
```
http://192.168.1.9:8080/web/camera.html  ❌ (Camera blocked!)
```

## Why?

Browsers require **HTTPS** or **localhost** for camera/microphone access for security reasons.

- ✅ `https://...` - Secure connection (requires SSL certificate)
- ✅ `http://localhost:...` - Local development (allowed)
- ❌ `http://192.168.x.x:...` - IP address (blocked!)

## Quick Test

1. **Start server:**
   ```bash
   cd api
   uvicorn main:app --host 0.0.0.0 --port 8080 --reload
   ```

2. **Open camera (localhost):**
   ```
   http://localhost:8080/web/camera.html
   ```
   - Click "Start Camera"
   - Allow camera/mic access ✅

3. **Open monitor (localhost):**
   ```
   http://localhost:8080/web/p2p_monitor.html
   ```
   - Click "Connect"
   - Video appears! ✅

## Alternative: Use HTTPS

If you need to access from other devices on the network, you need HTTPS:

1. Generate self-signed certificate:
   ```bash
   openssl req -x509 -newkey rsa:4096 -nodes -out cert.pem -keyout key.pem -days 365
   ```

2. Start server with SSL:
   ```bash
   uvicorn main:app --host 0.0.0.0 --port 8080 --ssl-keyfile=key.pem --ssl-certfile=cert.pem
   ```

3. Access via:
   ```
   https://192.168.1.9:8080/web/camera.html
   ```
   (Accept the security warning for self-signed cert)

## Status: ✅ Fixed - Use localhost URLs!
