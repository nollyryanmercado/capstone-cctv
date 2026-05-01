# Fix Recordings Manager Error

## 🔴 Error: "Failed to load recordings"

If you see this error when opening the recordings manager, follow these steps:

---

## ✅ Solution

### Step 1: Initialize Recordings System

**Run this command:**
```bash
init-recordings.bat
```

**What it does:**
- Creates `recordings/` folder
- Creates `recordings/metadata.json` file
- Verifies everything is set up correctly

**Expected output:**
```
[OK] Created/verified recordings directory: recordings
[OK] Created metadata file: recordings\metadata.json
[OK] Metadata is valid JSON with 0 recordings

✅ Recordings system initialized successfully!
```

---

### Step 2: Verify API Server is Running

**Check if API server is running on port 8080:**

1. Open browser
2. Go to: `http://192.168.1.9:8080/api/v1/health`
3. Should see: `{"status":"ok"}`

**If not working:**
- Make sure you ran `start-all.bat`
- Check if port 8080 is already in use
- Check server console for errors

---

### Step 3: Check API Endpoint in Recordings Manager

1. Open: `https://192.168.1.9:8000/web/recordings-manager.html`
2. Check API endpoint input field (top right)
3. Should be: `http://192.168.1.9:8080`
4. If different, update it and click "🔄 Refresh"

---

### Step 4: Test API Directly

**Open browser console (F12) and run:**
```javascript
fetch('http://192.168.1.9:8080/api/v1/recordings/list')
  .then(r => r.json())
  .then(d => console.log(d))
  .catch(e => console.error(e));
```

**Expected output:**
```json
{
  "recordings": [],
  "total": 0,
  "total_size": 0
}
```

**If you see an error:**
- Check CORS settings
- Check API server is running
- Check network connection

---

## 🐛 Common Issues

### Issue 1: "Failed to fetch"

**Cause:** API server not running or wrong endpoint

**Solution:**
1. Run `start-all.bat`
2. Verify endpoint: `http://192.168.1.9:8080`
3. Check server console for errors

### Issue 2: "CORS error"

**Cause:** CORS not configured properly

**Solution:**
- API already has CORS enabled
- Try different browser
- Check browser console for details

### Issue 3: "metadata.json not found"

**Cause:** Recordings directory not initialized

**Solution:**
1. Run `init-recordings.bat`
2. Restart API server
3. Refresh recordings manager

### Issue 4: "Invalid JSON"

**Cause:** Corrupted metadata.json file

**Solution:**
1. Delete `recordings/metadata.json`
2. Run `init-recordings.bat`
3. Restart API server

---

## 🔍 Debug Steps

### 1. Check Recordings Directory

**Verify folder exists:**
```
project/
└── recordings/
    └── metadata.json
```

**If missing:**
- Run `init-recordings.bat`

### 2. Check metadata.json Content

**Open:** `recordings/metadata.json`

**Should contain:**
```json
{
  "recordings": []
}
```

**If corrupted:**
- Delete file
- Run `init-recordings.bat`

### 3. Check API Server Logs

**Look for:**
```
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8080
```

**If errors:**
- Check Python dependencies
- Check port 8080 not in use
- Review error messages

### 4. Check Browser Console

**Press F12 and look for:**
- Network errors
- CORS errors
- JavaScript errors

**Common errors:**
- `net::ERR_CONNECTION_REFUSED` → API server not running
- `CORS policy` → CORS issue (shouldn't happen)
- `404 Not Found` → Wrong endpoint

---

## ✅ Verification

### After fixing, verify:

1. **Recordings directory exists:**
   - [ ] `recordings/` folder present
   - [ ] `recordings/metadata.json` exists

2. **API server running:**
   - [ ] `http://192.168.1.9:8080/api/v1/health` returns `{"status":"ok"}`
   - [ ] Server console shows no errors

3. **Recordings manager loads:**
   - [ ] Page loads without errors
   - [ ] Shows "No Recordings Yet" or list of recordings
   - [ ] No error messages

4. **Can interact:**
   - [ ] Can click "🔄 Refresh"
   - [ ] Stats show correct values
   - [ ] No console errors

---

## 🚀 Quick Fix Script

**If nothing works, run this:**

```bash
# 1. Initialize recordings
init-recordings.bat

# 2. Restart all services
start-all.bat

# 3. Wait 10 seconds for services to start

# 4. Open recordings manager
# https://192.168.1.9:8000/web/recordings-manager.html
```

---

## 📞 Still Not Working?

### Check These:

1. **Python version:**
   - Need Python 3.8+
   - Run: `python --version`

2. **Dependencies installed:**
   - Run: `pip install -r api/requirements.txt`

3. **Firewall:**
   - Allow port 8080
   - Allow port 8000

4. **Network:**
   - Check IP address is correct
   - Try `localhost` instead of `192.168.1.9`

5. **Browser:**
   - Try Chrome or Edge
   - Clear cache
   - Try incognito mode

---

## 📝 Summary

**To fix recordings manager error:**

1. ✅ Run `init-recordings.bat`
2. ✅ Run `start-all.bat`
3. ✅ Verify API at `http://192.168.1.9:8080/api/v1/health`
4. ✅ Open recordings manager
5. ✅ Check API endpoint is correct
6. ✅ Click "🔄 Refresh"

**Should work now!** 🎉

---

*Last Updated: April 26, 2026*
