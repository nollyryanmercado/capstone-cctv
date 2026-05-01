# Unicode Encoding Bug Fix

## Problem

The detection system was completely broken due to Unicode encoding errors on Windows.

### Root Cause
Python print statements containing Unicode characters (✓, ✗, ⚠) were causing `UnicodeEncodeError` on Windows systems using CP1252 encoding:

```
UnicodeEncodeError: 'charmap' codec can't encode character '\u2713' in position 0: character maps to <undefined>
```

This error occurred during `CCTVProcessor.__init__()`, preventing the entire detection system from initializing.

### Impact
- API server would crash silently when trying to initialize CCTVProcessor
- No detections would work
- Monitor page would show "Waiting for camera feed..." indefinitely
- No error messages visible to user (crash happened during initialization)

## Solution

Replaced all Unicode characters with ASCII equivalents in `api/services/cctv_processor.py`:

| Before | After |
|--------|-------|
| ✓      | [OK]  |
| ✗      | [FAIL] |
| ⚠      | [WARN] |

### Files Modified
- `api/services/cctv_processor.py` - Replaced 10+ Unicode characters

## Verification

Test script confirms the fix:
```bash
python test_simple_detection.py
```

Output shows:
```
[OK] YOLO MODEL LOADED SUCCESSFULLY!
[FRAME 1] Starting detection pipeline
[YOLO] Running detection on frame 1...
[Detection] [WARN] No YOLO persons found...
```

System now initializes without errors.

## Next Steps

1. **RESTART API SERVER** - Changes won't take effect until restart
2. Test detection with real camera feed
3. Verify face recognition is working
4. Check that names appear on person boxes

## Lessons Learned

- Always use ASCII characters in print statements for cross-platform compatibility
- Windows console encoding (CP1252) doesn't support many Unicode characters
- Silent crashes during initialization are hard to debug
- Test on target platform (Windows) before deployment

## Prevention

For future development:
- Use ASCII-only characters in logging/print statements
- Or set Python encoding explicitly: `PYTHONIOENCODING=utf-8`
- Or use logging module instead of print (handles encoding better)
- Test on Windows systems regularly
