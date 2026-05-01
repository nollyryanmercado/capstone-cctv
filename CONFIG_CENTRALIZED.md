# Configuration Centralized

## ✅ Changes Made

All API endpoints and URLs are now configured in `config.json` instead of input boxes in the UI.

---

## 📁 Configuration File

**Location:** `config.json` (root directory)

**Content:**
```json
{
  "apiEndpoint": "http://192.168.1.9:8080",
  "cameraUrl": "https://localhost:8000/web/",
  "monitorUrl": "https://192.168.1.9:8000/web/monitor.html",
  "recordingsUrl": "http://192.168.1.9:8888/web/recordings-manager.html",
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

## 🔧 Configuration Options

### URLs

| Option | Default | Description |
|--------|---------|-------------|
| `apiEndpoint` | `http://192.168.1.9:8080` | API server endpoint |
| `cameraUrl` | `https://localhost:8000/web/` | Camera page URL |
| `monitorUrl` | `https://192.168.1.9:8000/web/monitor.html` | Monitor page URL |
| `recordingsUrl` | `http://192.168.1.9:8888/web/recordings-manager.html` | Recordings manager URL |

### Authentication

| Option | Default | Description |
|--------|---------|-------------|
| `authToken` | `your-secret-token` | Bearer token for API authentication |

### Performance

| Option | Default | Description |
|--------|---------|-------------|
| `frameRate` | `5` | Frames per second for detection |
| `compressionQuality` | `0.7` | JPEG compression quality (0-1) |
| `requestTimeout` | `5000` | Request timeout in milliseconds |
| `maxRetries` | `2` | Maximum retry attempts |

### Features

| Option | Default | Description |
|--------|---------|-------------|
| `recognitionEnabled` | `true` | Enable face recognition |
| `muteCameraSound` | `true` | Mute camera shutter sound |

---

## 🎯 Changes in UI

### Monitor Page (`web/monitor.html`)

**Before:**
- API Endpoint input box
- Auth Token input box
- Reconnect button
- Open Camera button → relative path

**After:**
- Settings section shows "Configuration loaded from config.json"
- No input boxes
- Open Camera button → `https://localhost:8000/web/`
- All settings loaded from config.json

### Recordings Manager (`web/recordings-manager.html`)

**Before:**
- API Endpoint input box in toolbar
- Manual endpoint configuration

**After:**
- No input box
- API endpoint loaded from config.json
- Back to Monitor link uses config

---

## 🚀 How It Works

### Automatic Config Loading

Both pages automatically load `config.json` on startup:

```javascript
// Load configuration
let config = {
  apiEndpoint: 'http://192.168.1.9:8080',
  // ... defaults
};

// Load config from file
fetch('/web/config.json')
  .then(r => r.json())
  .then(data => {
    config = data;
    console.log('Config loaded:', config);
  })
  .catch(err => {
    console.warn('Failed to load config.json, using defaults:', err);
  });
```

### Fallback to Defaults

If `config.json` fails to load:
- Uses hardcoded defaults
- Shows warning in console
- System continues to work

### Usage in Code

All functions now use `config` object:

```javascript
// Before
const endpoint = document.getElementById('cfg-endpoint').value.trim();

// After
const endpoint = config.apiEndpoint;
```

---

## 📝 Customization

### Change API Endpoint

Edit `config.json`:
```json
{
  "apiEndpoint": "http://your-server:8080"
}
```

### Change Camera URL

Edit `config.json`:
```json
{
  "cameraUrl": "https://your-camera-url/web/"
}
```

### Change Auth Token

Edit `config.json`:
```json
{
  "authToken": "your-new-token"
}
```

**Important:** Restart services after changing config!

---

## 🔍 Verification

### Check Config Loads

1. Open browser console (F12)
2. Open monitor or recordings manager
3. Look for: `Config loaded: {apiEndpoint: "...", ...}`

### Check Config Values

In browser console:
```javascript
console.log(config);
```

Should show all config values.

---

## 🎯 Benefits

### Before (Input Boxes)

- ❌ Users could change settings accidentally
- ❌ Settings not persistent across sessions
- ❌ Different settings on different pages
- ❌ Cluttered UI
- ❌ Manual configuration needed

### After (Config File)

- ✅ Centralized configuration
- ✅ Persistent settings
- ✅ Consistent across all pages
- ✅ Clean UI
- ✅ Easy to manage
- ✅ Version control friendly

---

## 🐛 Troubleshooting

### Config Not Loading

**Symptoms:**
- Console shows "Failed to load config.json"
- Using default values

**Solutions:**
1. Check `config.json` exists in root directory
2. Check JSON syntax is valid
3. Check web server is serving the file
4. Try accessing: `http://192.168.1.9:8888/web/config.json`

### Wrong Endpoint

**Symptoms:**
- Connection fails
- 404 errors

**Solutions:**
1. Check `apiEndpoint` in config.json
2. Verify API server is running
3. Check port number is correct
4. Restart services

### Camera Button Not Working

**Symptoms:**
- Opens wrong URL
- 404 error

**Solutions:**
1. Check `cameraUrl` in config.json
2. Should be: `https://localhost:8000/web/`
3. Verify HTTPS server is running on port 8000

---

## 📊 File Changes

### Modified Files

1. **config.json**
   - Added `cameraUrl`
   - Added `monitorUrl`
   - Added `recordingsUrl`

2. **web/monitor.html**
   - Removed API endpoint input
   - Removed auth token input
   - Removed reconnect button
   - Added config loading
   - Updated Open Camera button
   - All functions use config

3. **web/recordings-manager.html**
   - Removed API endpoint input
   - Added config loading
   - Updated back link
   - All functions use config

---

## ✅ Summary

**What Changed:**
- ✅ All API inputs removed from UI
- ✅ Configuration centralized in config.json
- ✅ Open Camera button → `https://localhost:8000/web/`
- ✅ Clean, professional UI
- ✅ Easy to configure

**How to Use:**
1. Edit `config.json` for any changes
2. Restart services
3. Refresh browser
4. Done!

**Result:**
- Professional configuration management
- Clean UI without input boxes
- Consistent settings across pages
- Easy to maintain

---

*Last Updated: April 26, 2026*
*Configuration centralized successfully*
