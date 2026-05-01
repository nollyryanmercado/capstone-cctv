# ⚠️ IMPORTANT: How to Access the Pages

## ❌ WRONG WAY (What you're doing now):
```
Opening the HTML file directly from file explorer
file:///C:/Users/Ryan/.../web/camera.html
```
**This will NOT work!** Camera access is blocked on `file://` protocol.

## ✅ CORRECT WAY:

### Step 1: Make sure server is running
```bash
cd api
uvicorn main:app --host 0.0.0.0 --port 8080 --reload
```

You should see:
```
INFO:     Uvicorn running on http://0.0.0.0:8080
```

### Step 2: Open browser and type these URLs:

**Test Page (verify server works):**
```
http://localhost:8080/web/test.html
```

**Camera Page:**
```
http://localhost:8080/web/camera.html
```

**Monitor Page:**
```
http://localhost:8080/web/p2p_monitor.html
```

## Why This Matters

| Method | URL | Camera Access |
|--------|-----|---------------|
| ❌ File Explorer | `file:///C:/...` | **BLOCKED** |
| ✅ Web Server | `http://localhost:8080/web/...` | **ALLOWED** |

## Quick Test

1. **Start server** (in terminal):
   ```bash
   cd C:\Users\Ryan\OneDrive - A. Magsaysay, Inc\Desktop\mobile\api
   uvicorn main:app --host 0.0.0.0 --port 8080 --reload
   ```

2. **Open browser** and go to:
   ```
   http://localhost:8080/web/test.html
   ```

3. **Click "Test Camera"** button
   - If it says "✅ Camera access works!" → You're good!
   - If it says "❌ ERROR" → Check the error message

4. **Then open the camera page**:
   ```
   http://localhost:8080/web/camera.html
   ```

## Troubleshooting

### "Cannot read properties of undefined"
**Cause**: You're opening the file directly (file:// protocol)
**Fix**: Use `http://localhost:8080/web/camera.html` instead

### "404 Not Found"
**Cause**: Server is not running
**Fix**: Start the server first (see Step 1 above)

### "Connection refused"
**Cause**: Wrong port or server crashed
**Fix**: Check server terminal for errors, restart server

## Remember:
**ALWAYS access via `http://localhost:8080/web/...`**
**NEVER open HTML files directly from file explorer!**
