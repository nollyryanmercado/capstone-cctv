# Server Architecture - Final Setup

## Three Separate Servers

### 1. API Server (Port 8080)
**File**: `api/main.py`
**Start**: `py -m uvicorn api.main:app --host 0.0.0.0 --port 8080 --reload`
**Purpose**: Backend API endpoints
- Face recognition
- Detection processing
- WebSocket connections
- WebRTC signaling

**DO NOT TOUCH** - This is your main API

### 2. HTTP Static Server (Port 8000)
**File**: `start_http_server.py`
**Start**: `python start_http_server.py`
**Purpose**: Serve static web files via HTTP (for mobile)
- Serves files from `web/` directory
- No SSL certificates needed
- Mobile app uses this
- URL: `http://192.168.1.9:8000/monitor.html`

### 3. HTTPS Static Server (Port 8001)
**File**: `start_server.py`
**Start**: `python start_server.py`
**Purpose**: Serve static web files via HTTPS (for browser camera)
- Serves files from `web/` directory via API
- Self-signed SSL certificate
- Browser camera access requires HTTPS
- URL: `https://192.168.1.9:8001/web/monitor.html`

## Why Three Servers?

```
┌─────────────────────────────────────────────────────────┐
│  API Server (8080)                                      │
│  - Backend logic                                        │
│  - Face recognition                                     │
│  - WebSocket/WebRTC                                     │
│  - DO NOT TOUCH                                         │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  HTTP Server (8000)                                     │
│  - Static files only                                    │
│  - No SSL (mobile friendly)                             │
│  - Serves: web/monitor.html                             │
│  - Mobile app uses this                                 │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  HTTPS Server (8001)                                    │
│  - Static files via API                                 │
│  - SSL certificate (self-signed)                        │
│  - Serves: /web/monitor.html                            │
│  - Browser camera uses this                             │
└─────────────────────────────────────────────────────────┘
```

## URL Structure

### Mobile App:
```
http://192.168.1.9:8000/monitor.html
                  ↓
         HTTP Static Server
                  ↓
         Serves: web/monitor.html
```

### Browser (Camera):
```
https://192.168.1.9:8001/web/
                   ↓
          HTTPS Server (API)
                   ↓
          Serves: web/index.html
```

### Browser (Monitor):
```
https://192.168.1.9:8001/web/monitor.html
                   ↓
          HTTPS Server (API)
                   ↓
          Serves: web/monitor.html
```

### API Calls (All):
```
http://192.168.1.9:8080/api/v1/...
                  ↓
            API Server
                  ↓
         Backend processing
```

## Start Everything

```bash
start-all.bat
```

This starts:
1. API Server (8080) - Backend
2. HTTP Server (8000) - Mobile static files
3. HTTPS Server (8001) - Browser static files
4. Expo Dev Server - Mobile camera

## Files Created

- `start_http_server.py` - Simple HTTP static file server
- Modified `start_server.py` - Now uses port 8001
- Modified `start-all.bat` - Starts all three servers
- Modified `components/WebRTCMonitorView.tsx` - Uses HTTP 8000

## Why This Works

### Mobile App:
- Uses HTTP (port 8000)
- No SSL validation needed
- Simple static file server
- No certificate issues

### Browser:
- Uses HTTPS (port 8001)
- Camera access requires HTTPS
- Self-signed cert (accept once)
- Full API features

### API:
- Stays on port 8080
- Not touched
- Backend only
- All clients connect to it

## Testing

### Test HTTP Server:
```
http://192.168.1.9:8000/monitor.html
```
Should load in browser (and mobile app)

### Test HTTPS Server:
```
https://192.168.1.9:8001/web/monitor.html
```
Should load in browser (accept cert warning)

### Test API:
```
http://192.168.1.9:8080/api/v1/health
```
Should return: `{"status":"healthy"}`

## Summary

- **API (8080)** - Backend, DO NOT TOUCH
- **HTTP (8000)** - Mobile static files, no SSL
- **HTTPS (8001)** - Browser static files, with SSL
- All three run simultaneously
- Mobile uses HTTP, browser uses HTTPS
- API stays separate and unchanged
