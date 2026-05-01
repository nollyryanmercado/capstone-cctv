# Mobile Monitor Simplified

## Problem
The mobile app was trying to embed WebRTC in a WebView, which was:
- Complex and unreliable
- Hanging/freezing
- Difficult to debug
- Overkill for a POC

## Solution
Simplified the mobile monitor to just **open the web monitor page in the phone's browser**.

### Changes Made
- Removed WebView embedding
- Removed complex WebRTC signaling code
- Added simple "Open in Browser" button
- Shows monitor URL for manual access

## How to Use

### From Mobile App:
1. Open the mobile app
2. Tap "Monitor Feed" in the menu
3. Tap "Open Monitor in Browser"
4. Monitor page opens in your phone's browser
5. Select camera source and view live detection

### Direct Access:
You can also just open this URL directly in your phone's browser:
```
http://192.168.1.9:8000/monitor.html
```

## Benefits

✅ **Simple** - No complex WebView/WebRTC setup
✅ **Reliable** - Uses native browser (better WebRTC support)
✅ **Debuggable** - Can use browser dev tools
✅ **Faster** - No WebView overhead
✅ **Better UX** - Full browser features (zoom, refresh, etc.)

## For Production

If you need embedded monitoring in the future, consider:
- Native WebRTC implementation (not WebView)
- React Native WebRTC library
- Or keep it as browser-based (simpler maintenance)

For a POC/school project, opening in browser is perfectly fine!

## Files Modified
- `components/WebRTCMonitorView.tsx` - Simplified to button that opens browser

## No Dependencies Needed
- Can now remove `react-native-webview` if desired (not required anymore)
- Simpler package.json
- Fewer potential issues
