# Monitor Buttons URLs Fixed ✅

## Issue Fixed
The monitor.html had outdated hardcoded URLs in the default config that were causing the buttons to open incorrect URLs.

## Changes Made

### Before (Incorrect):
```javascript
let config = {
  apiEndpoint: 'http://192.168.1.9:8080',
  cameraUrl: 'https://localhost:8000/web/',           // ❌ localhost instead of IP
  recordingsUrl: 'http://192.168.1.9:8888/web/recordings-manager.html', // ❌ old port 8888
  authToken: 'your-secret-token'
};
```

### After (Fixed):
```javascript
let config = {
  apiEndpoint: 'http://192.168.1.9:8080',
  cameraUrl: 'https://192.168.1.9:8000/web/',         // ✅ correct IP address
  recordingsUrl: 'http://192.168.1.9:8001/web/recordings-manager.html', // ✅ correct port 8001
  authToken: 'your-secret-token'
};
```

## Button Functionality

### 📹 Open Camera Button
- **URL**: `https://192.168.1.9:8000/web/`
- **Purpose**: Opens camera page for browser-based streaming
- **Protocol**: HTTPS (required for camera access)

### 📁 Manage Recordings Button  
- **URL**: `http://192.168.1.9:8001/web/recordings-manager.html`
- **Purpose**: Opens recordings management interface
- **Protocol**: HTTP (avoids mixed content issues)

## How It Works

1. **Default Config**: Fallback URLs are now correct
2. **Config Loading**: Attempts to load `../config.json` 
3. **Config Merge**: Merges loaded config with defaults
4. **Button Functions**: Use `config.cameraUrl` and `config.recordingsUrl`

```javascript
function openCamera() {
  window.open(config.cameraUrl, '_blank');     // Uses correct URL
}

function openRecordings() {
  window.open(config.recordingsUrl, '_blank'); // Uses correct URL  
}
```

## Verification

### Test the Buttons:
1. Open monitor: `http://192.168.1.9:8001/web/monitor.html`
2. Click "📹 Open Camera" → Should open `https://192.168.1.9:8000/web/`
3. Click "📁 Manage Recordings" → Should open `http://192.168.1.9:8001/web/recordings-manager.html`

### Expected Behavior:
- ✅ Camera button opens HTTPS camera page (for getUserMedia)
- ✅ Recordings button opens HTTP recordings manager (no SSL issues)
- ✅ Both buttons open in new tabs
- ✅ URLs match the dual server setup (8000 HTTPS, 8001 HTTP)

## URL Structure Summary

| Service | Port | Protocol | URL |
|---------|------|----------|-----|
| API Server | 8080 | HTTP | `http://192.168.1.9:8080` |
| Web Server (Camera) | 8000 | HTTPS | `https://192.168.1.9:8000/web/` |
| Web Server (Monitor/Recordings) | 8001 | HTTP | `http://192.168.1.9:8001/web/` |

**All monitor buttons now use the correct URLs!** ✅

---

*Fixed: April 26, 2026*
*Monitor buttons now open correct URLs*