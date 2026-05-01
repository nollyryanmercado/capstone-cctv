# Auto-Stop Recording - Visual Diagram

## 🎬 Recording Lifecycle

```
┌─────────────────────────────────────────────────────────────────┐
│                    AUTO-STOP RECORDING FLOW                      │
└─────────────────────────────────────────────────────────────────┘

┌──────────────┐
│ Person       │
│ Enters Frame │
└──────┬───────┘
       │
       ▼
┌──────────────────────┐
│ Detection: YES       │
│ lastDetectionTime =  │
│ current time         │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ START RECORDING      │
│ Status: ⏺️ Recording │
│ Color: Red           │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Person Present       │
│ Detection: YES       │
│ lastDetectionTime =  │
│ current time (reset) │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Recording Continues  │
│ Duration: 00:05      │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Person Leaves Frame  │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Detection: NO        │
│ lastDetectionTime =  │
│ unchanged            │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Recording Continues  │
│ (Grace Period)       │
│ Duration: 00:10      │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Check Timer          │
│ Time since last =    │
│ 5 seconds            │
│ < 10 seconds         │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Continue Recording   │
│ Duration: 00:15      │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Check Timer          │
│ Time since last =    │
│ 10 seconds           │
│ >= 10 seconds ✓      │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ STOP RECORDING       │
│ Status: Not Recording│
│ Color: Gray          │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Upload to Server     │
│ Via WebSocket        │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Save to recordings/  │
│ Update metadata.json │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ DONE ✓               │
│ Recording Available  │
│ in Manager           │
└──────────────────────┘
```

---

## 🔄 Timer Reset Scenario

```
┌─────────────────────────────────────────────────────────────────┐
│                    TIMER RESET FLOW                              │
└─────────────────────────────────────────────────────────────────┘

┌──────────────┐
│ Recording    │
│ Active       │
└──────┬───────┘
       │
       ▼
┌──────────────────────┐
│ Person Leaves        │
│ lastDetectionTime =  │
│ 0:05                 │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Time: 0:10           │
│ Since last: 5s       │
│ < 10s → Continue     │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Time: 0:12           │
│ Since last: 7s       │
│ < 10s → Continue     │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Person Returns! 🎉   │
│ Detection: YES       │
│ lastDetectionTime =  │
│ 0:12 (RESET!)        │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Recording Continues  │
│ Timer Reset to 0     │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Person Leaves Again  │
│ lastDetectionTime =  │
│ 0:12 (unchanged)     │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Time: 0:22           │
│ Since last: 10s      │
│ >= 10s → STOP ✓      │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Recording Stopped    │
│ Total: ~17 seconds   │
└──────────────────────┘
```

---

## ⏱️ Timeline Visualization

```
Time    Event                   Detection   Timer   Action
────────────────────────────────────────────────────────────────
0:00    Person enters           YES         0s      Start recording
0:02    Person present          YES         0s      Continue
0:05    Person present          YES         0s      Continue
0:08    Person leaves           NO          0s      Continue (grace)
0:10    Still no person         NO          2s      Continue
0:12    Still no person         NO          4s      Continue
0:15    Still no person         NO          7s      Continue
0:18    Still no person         NO          10s     STOP! Upload!
        ↑                       ↑           ↑       ↑
        Last detection          No new      Timer   Auto-stop
        at 0:08                 detection   reached triggered
```

---

## 🔍 Detection Check Cycle

```
┌─────────────────────────────────────────────────────────────────┐
│                    DETECTION CHECK CYCLE                         │
│                    (Every 500ms)                                 │
└─────────────────────────────────────────────────────────────────┘

    ┌──────────────────┐
    │ Capture Frame    │
    │ from Video       │
    └────────┬─────────┘
             │
             ▼
    ┌──────────────────┐
    │ Convert to JPEG  │
    │ (80% quality)    │
    └────────┬─────────┘
             │
             ▼
    ┌──────────────────┐
    │ Send to API      │
    │ via WebSocket    │
    └────────┬─────────┘
             │
             ▼
    ┌──────────────────┐
    │ API Processing   │
    │ - YOLO detection │
    │ - Face detection │
    │ - Recognition    │
    └────────┬─────────┘
             │
             ▼
    ┌──────────────────┐
    │ Receive Results  │
    │ - Faces          │
    │ - Objects        │
    │ - Tracking       │
    └────────┬─────────┘
             │
             ▼
    ┌──────────────────┐
    │ handleResult()   │
    │ - Update UI      │
    │ - Draw boxes     │
    │ - Update stats   │
    └────────┬─────────┘
             │
             ▼
    ┌──────────────────┐
    │ checkAutoRecord()│
    │ - Check timer    │
    │ - Start/Stop     │
    └────────┬─────────┘
             │
             ▼
    ┌──────────────────┐
    │ Wait 500ms       │
    └────────┬─────────┘
             │
             └──────────┐
                        │
                        ▼
                    (Repeat)
```

---

## 🎯 Decision Tree

```
┌─────────────────────────────────────────────────────────────────┐
│                    AUTO-STOP DECISION TREE                       │
└─────────────────────────────────────────────────────────────────┘

                    Detection Result Received
                              │
                              ▼
                    ┌─────────────────┐
                    │ Has Detections? │
                    └────────┬────────┘
                             │
                ┌────────────┴────────────┐
                │                         │
               YES                       NO
                │                         │
                ▼                         ▼
    ┌───────────────────┐    ┌───────────────────┐
    │ Update            │    │ Keep              │
    │ lastDetectionTime │    │ lastDetectionTime │
    │ = now             │    │ unchanged         │
    └────────┬──────────┘    └────────┬──────────┘
             │                         │
             └────────────┬────────────┘
                          │
                          ▼
                ┌─────────────────┐
                │ Is Recording?   │
                └────────┬────────┘
                         │
            ┌────────────┴────────────┐
            │                         │
           YES                       NO
            │                         │
            ▼                         ▼
┌───────────────────────┐   ┌───────────────────┐
│ Calculate             │   │ Check if should   │
│ timeSinceLastDetection│   │ start recording   │
└────────┬──────────────┘   └───────────────────┘
         │
         ▼
┌───────────────────────┐
│ Time >= 10 seconds?   │
└────────┬──────────────┘
         │
    ┌────┴────┐
    │         │
   YES       NO
    │         │
    ▼         ▼
┌───────┐  ┌──────────┐
│ STOP  │  │ Continue │
│ NOW!  │  │ Recording│
└───────┘  └──────────┘
```

---

## 📊 State Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    RECORDING STATE DIAGRAM                       │
└─────────────────────────────────────────────────────────────────┘

                    ┌─────────────┐
                    │   IDLE      │
                    │ Not         │
                    │ Recording   │
                    └──────┬──────┘
                           │
                    Person Detected
                    Auto-record ON
                           │
                           ▼
                    ┌─────────────┐
                    │  RECORDING  │
                    │  Active     │
                    │  ⏺️ Red     │
                    └──────┬──────┘
                           │
                    ┌──────┴──────┐
                    │             │
            Person Present    Person Leaves
                    │             │
                    ▼             ▼
            ┌─────────────┐ ┌─────────────┐
            │  RECORDING  │ │  RECORDING  │
            │  Continue   │ │  Grace      │
            │  Reset Timer│ │  Period     │
            └──────┬──────┘ └──────┬──────┘
                   │               │
                   └───────┬───────┘
                           │
                    Timer < 10s
                           │
                           ▼
                    ┌─────────────┐
                    │  RECORDING  │
                    │  Monitoring │
                    │  Timer      │
                    └──────┬──────┘
                           │
                    Timer >= 10s
                           │
                           ▼
                    ┌─────────────┐
                    │  STOPPING   │
                    │  Finalizing │
                    └──────┬──────┘
                           │
                           ▼
                    ┌─────────────┐
                    │  UPLOADING  │
                    │  To Server  │
                    └──────┬──────┘
                           │
                           ▼
                    ┌─────────────┐
                    │   IDLE      │
                    │ Ready for   │
                    │ Next        │
                    └─────────────┘
```

---

## 🔢 Timing Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    TIMING DIAGRAM                                │
│                    (10 Second Auto-Stop)                         │
└─────────────────────────────────────────────────────────────────┘

Time (s)  0    2    4    6    8    10   12   14   16   18   20
          │    │    │    │    │    │    │    │    │    │    │
Person    ████████████████████████████                            
Present   │<──── In Frame ────>│                                  
          │                    │                                  
Detection ✓    ✓    ✓    ✓    ✓    ✗    ✗    ✗    ✗    ✗    ✗
          │    │    │    │    │    │    │    │    │    │    │
Timer     0    0    0    0    0    2    4    6    8    10   --
(seconds) │    │    │    │    │    │    │    │    │    │    │
          │    │    │    │    │    │    │    │    │    │    │
Recording ████████████████████████████████████████████████████
Status    │<────────── Active ──────────>│ STOP!              
          │                              │                     
          START                          STOP & UPLOAD         
          (Person detected)              (10s no detection)    

Legend:
  ████  Person present / Recording active
  ✓     Detection: YES
  ✗     Detection: NO
  0-10  Timer countdown (seconds since last detection)
```

---

## 🎬 Multiple Scenarios

### Scenario A: Simple Stop
```
0s  ──► Person enters ──► Recording starts
5s  ──► Person present ──► Continue
10s ──► Person leaves  ──► Grace period starts
20s ──► Still no person ──► STOP (10s passed)
```

### Scenario B: Return Before Stop
```
0s  ──► Person enters  ──► Recording starts
5s  ──► Person leaves  ──► Grace period starts
12s ──► Person returns ──► Timer RESET
15s ──► Person leaves  ──► Grace period starts
25s ──► Still no person ──► STOP (10s passed)
```

### Scenario C: Multiple People
```
0s  ──► Person A enters ──► Recording starts
5s  ──► Person B enters ──► Continue (2 people)
10s ──► Person A leaves ──► Continue (1 person)
15s ──► Person B leaves ──► Grace period starts
25s ──► No one present  ──► STOP (10s passed)
```

### Scenario D: Quick Return
```
0s  ──► Person enters ──► Recording starts
5s  ──► Person leaves ──► Grace period starts
10s ──► Person returns ──► Timer RESET (5s passed)
12s ──► Person leaves ──► Grace period starts
22s ──► No one present ──► STOP (10s passed)
```

---

## 📈 Performance Graph

```
┌─────────────────────────────────────────────────────────────────┐
│                    DETECTION FREQUENCY                           │
└─────────────────────────────────────────────────────────────────┘

Detections per second: 2 (every 500ms)

Time (s)  0    1    2    3    4    5    6    7    8    9    10
          │    │    │    │    │    │    │    │    │    │    │
Checks    ✓✓   ✓✓   ✓✓   ✓✓   ✓✓   ✓✓   ✓✓   ✓✓   ✓✓   ✓✓   ✓✓
          │    │    │    │    │    │    │    │    │    │    │
Total     2    4    6    8    10   12   14   16   18   20   22
Checks    │    │    │    │    │    │    │    │    │    │    │

Each ✓ = 1 detection check (500ms interval)
Total checks in 10 seconds = 20 checks
Precision = ±500ms (±1 check)
```

---

## 🎯 Summary Flowchart

```
START
  │
  ▼
Person Detected? ──NO──► Continue Monitoring
  │
 YES
  │
  ▼
Start Recording
  │
  ▼
┌─────────────────┐
│ Monitor Loop    │
│ (Every 500ms)   │
└────────┬────────┘
         │
         ▼
Detection? ──YES──► Reset Timer ──┐
         │                        │
         NO                       │
         │                        │
         ▼                        │
Timer >= 10s? ──NO──► Continue ──┘
         │
        YES
         │
         ▼
Stop Recording
         │
         ▼
Upload to Server
         │
         ▼
END
```

---

*Visual diagrams to help understand the auto-stop recording feature*
