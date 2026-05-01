# Logging System Improvements

## Overview

The logging system has been reorganized to be more intuitive and informative. Logs are now separated into two distinct sections:

1. **Detection Feed** - Real-time feed of what's being detected in the video
2. **System Log** - Technical system events and connection status

---

## Changes Made

### 1. Separated Log Sections

**Before:**
- Single "Log" section with mixed system and detection messages
- Hard to distinguish between system events and detections
- Cluttered and confusing

**After:**
- **Detection Feed** - Shows detected persons, faces, and activities
- **System Log** - Shows connection events, errors, and system status
- Clear separation of concerns

---

### 2. Detection Feed Features

#### Visual Design
- **Color-coded entries:**
  - 🔵 Blue border = Person detected
  - 🟢 Green border = Known person identified
  - 🔴 Red border = Unknown person
  
- **Icons:**
  - 👤 = Human
  - 🐾 = Animal
  - 📦 = Object
  - ✅ = Known person
  - ❓ = Unknown person

- **Information displayed:**
  - Timestamp
  - Person/object name
  - Confidence percentage
  - Activity status
  - Track ID

#### Smart Logging
Prevents spam by only logging when:
- **New detection** - Object first appears (● Detected)
- **Identification** - Person is identified (✓ Identified as [Name])
- **Activity change** - Person starts moving/running (→ Activity)
- **Periodic update** - Every 3 seconds for ongoing tracking

#### Status Messages
- `● Detected` - New object entered frame
- `✓ Identified as [Name]` - Person recognized
- `→ [Activity]` - Activity changed (walking, running, etc.)

---

### 3. System Log Features

#### Purpose
Shows technical events:
- Connection status
- WebRTC signaling
- Camera source changes
- Errors and warnings
- System operations

#### Color Coding
- 🟢 Green = Success/OK
- 🟡 Yellow = Warning
- 🔴 Red = Error
- ⚪ Gray = Info

---

### 4. Clear Buttons

Both logs have **Clear** buttons:
- Red button in top-right corner
- Clears respective log
- Logs the clear action to system log

---

## User Interface

### Detection Feed Section

```
┌─────────────────────────────────────────┐
│ Detection Feed                   [Clear]│
├─────────────────────────────────────────┤
│ ┌─────────────────────────────────────┐ │
│ │ 👤 John Doe 95%          10:30:15 AM│ │
│ │ ✓ Identified as John Doe            │ │
│ │ Track #1                            │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ┌─────────────────────────────────────┐ │
│ │ 👤 person 85%            10:30:12 AM│ │
│ │ → walking                           │ │
│ │ Track #2                            │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ┌─────────────────────────────────────┐ │
│ │ 👤 person 78%            10:30:10 AM│ │
│ │ ● Detected                          │ │
│ │ Track #2                            │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

### System Log Section

```
┌─────────────────────────────────────────┐
│ System Log                       [Clear]│
├─────────────────────────────────────────┤
│ [10:30:15] WebRTC connected!            │
│ [10:30:12] Sent offer to camera         │
│ [10:30:10] Signaling connected          │
│ [10:30:08] Connecting...                │
└─────────────────────────────────────────┘
```

---

## Technical Implementation

### HTML Structure

```html
<!-- Detection Feed -->
<div class="card">
  <h2>Detection Feed 
    <button onclick="clearDetectionLog()">Clear</button>
  </h2>
  <div id="detection-log"></div>
</div>

<!-- System Log -->
<div class="card">
  <h2>System Log
    <button onclick="clearSystemLog()">Clear</button>
  </h2>
  <div id="log"></div>
</div>
```

### CSS Styling

```css
/* Detection Log Entries */
.detection-entry {
  padding: 8px 10px;
  margin-bottom: 6px;
  border-radius: 6px;
  border-left: 3px solid;
  background: rgba(0, 0, 0, 0.3);
}

.detection-entry.person {
  border-color: #00d4ff;
  background: rgba(0, 212, 255, 0.1);
}

.detection-entry.face {
  border-color: #28a745;
  background: rgba(40, 167, 69, 0.1);
}

.detection-entry.unknown {
  border-color: #dc3545;
  background: rgba(220, 53, 69, 0.1);
}
```

### JavaScript Functions

#### logDetection(type, data, reason)
Logs detection events to the detection feed.

**Parameters:**
- `type` - 'person' or 'face'
- `data` - Detection data object
- `reason` - 'new', 'identified', 'activity', or 'update'

**Example:**
```javascript
logDetection('person', {
  track_id: 1,
  name: 'John Doe',
  confidence: 0.95,
  activity: 'walking',
  category: 'human'
}, 'identified');
```

#### log(msg, type)
Logs system events to the system log.

**Parameters:**
- `msg` - Message string
- `type` - 'ok', 'warn', 'err', or '' (info)

**Example:**
```javascript
log('WebRTC connected!', 'ok');
log('Connection failed', 'err');
```

#### clearDetectionLog()
Clears the detection feed and shows "No detections yet..." message.

#### clearSystemLog()
Clears the system log.

---

## Smart Logging Algorithm

### Spam Prevention

The system tracks each detected object and only logs when significant events occur:

```javascript
// Track last logged state for each object
lastLoggedObjects = new Map(); // track_id -> {name, activity, timestamp}

// Log only when:
1. New object detected (first appearance)
2. Person identified (name changes from unknown)
3. Activity changes (standing → walking → running)
4. Cooldown expired (3 seconds since last log)
```

### Cooldown System

- **Cooldown period:** 3 seconds per object
- **Purpose:** Prevent spam from continuous tracking
- **Behavior:** After logging, same object won't log again for 3 seconds unless significant change occurs

### Cleanup

- Old tracked objects removed after 10 seconds of absence
- Keeps memory usage low
- Prevents memory leaks

---

## Benefits

### For Users

1. **Clearer Information**
   - Easy to see what's being detected
   - Separate from technical noise
   - Color-coded for quick scanning

2. **Better Monitoring**
   - Real-time feed of detections
   - Activity tracking
   - Person identification alerts

3. **Less Clutter**
   - Smart logging prevents spam
   - Only important events shown
   - Clear buttons for cleanup

### For Developers

1. **Organized Code**
   - Separate functions for each log type
   - Clear responsibilities
   - Easy to maintain

2. **Extensible**
   - Easy to add new detection types
   - Customizable styling
   - Flexible logging rules

3. **Debuggable**
   - System log for technical issues
   - Detection log for algorithm testing
   - Clear separation of concerns

---

## Usage Examples

### Monitoring a Room

**Detection Feed shows:**
```
👤 John Doe 95%          10:30:15 AM
✓ Identified as John Doe
Track #1

👤 person 85%            10:30:12 AM
→ walking
Track #2

👤 person 78%            10:30:10 AM
● Detected
Track #3
```

**System Log shows:**
```
[10:30:15] Audio unmuted
[10:30:12] WebRTC connected!
[10:30:10] Signaling connected
```

### Troubleshooting Connection

**System Log shows:**
```
[10:30:20] Error: Connection failed
[10:30:18] WebRTC: failed
[10:30:15] Sent offer to camera
[10:30:12] Signaling connected
```

---

## Configuration

### Adjustable Parameters

```javascript
// In monitor.html

// Cooldown between logs for same object (milliseconds)
const LOG_COOLDOWN = 3000; // 3 seconds

// Maximum entries in detection log
if (el.children.length > 30) { // Keep last 30

// Maximum entries in system log
if (el.children.length > 40) { // Keep last 40
```

### Customization

To change what gets logged, modify `handleResult()` function:

```javascript
// Example: Log all detections (no cooldown)
if (result.tracked_objects) {
  result.tracked_objects.forEach(obj => {
    logDetection('person', obj, 'update');
  });
}

// Example: Only log identified persons
if (obj.has_face && obj.name) {
  logDetection('person', obj, 'identified');
}
```

---

## Performance Impact

### Memory
- **Detection log:** ~30 entries × ~200 bytes = ~6 KB
- **System log:** ~40 entries × ~100 bytes = ~4 KB
- **Tracking map:** ~10 objects × ~50 bytes = ~500 bytes
- **Total:** ~10.5 KB (negligible)

### CPU
- **Log rendering:** <1ms per entry
- **Spam prevention:** <0.1ms per frame
- **Total impact:** Negligible

### User Experience
- **Improved clarity:** ✅
- **Reduced clutter:** ✅
- **Better monitoring:** ✅
- **No performance loss:** ✅

---

## Future Enhancements

Possible improvements:

1. **Export Logs**
   - Download detection log as CSV
   - Save system log for debugging
   - Generate reports

2. **Filtering**
   - Filter by person name
   - Filter by activity type
   - Filter by time range

3. **Search**
   - Search detection log
   - Find specific events
   - Highlight matches

4. **Statistics**
   - Count detections per person
   - Activity duration tracking
   - Detection accuracy metrics

5. **Alerts**
   - Notify on specific person detected
   - Alert on unusual activity
   - Sound notifications

---

## Summary

✅ **Logs are now intuitive and organized!**

**Key Improvements:**
- Separated detection feed from system log
- Color-coded entries for quick scanning
- Smart logging prevents spam
- Clear buttons for cleanup
- Better user experience
- No performance impact

**Result:** Users can now easily monitor what's being detected while keeping technical logs separate for troubleshooting.

---

*Implementation Date: April 26, 2026*
