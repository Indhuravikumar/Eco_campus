# EcoCampus — Professional IoT Dustbin Monitoring Frontend

A responsive, colourful and professional frontend for a college smart dustbin / waste-level monitoring system.

## Files

- `index.html` — complete application structure
- `style.css` — professional responsive UI
- `app.js` — bin data, dashboard rendering, alerts, filters and IoT integration hooks

## Run

Just open `index.html` in Chrome/Edge.

For VS Code, you can also use Live Server.

## Demo data

The frontend contains 10 bins mapped to campus locations:

- Block 1 — Floor 1, 2, 3, 4, 5 (bin ids 1–5)
- Block 2 — Floor 1, 2, 3, 4, 5 (bin ids 6–10)

Edit the `bins` array at the top of `app.js` if your block/floor names differ,
or if you have a different number of bins.

A small simulator changes the levels every 12 seconds so the dashboard looks live during a college demo.

## Ordering (fullest bin first)

Every list in the UI (dashboard, All Bins table, Alerts page, notification
popover) is sorted with `sortByPriority()` in `app.js`:

1. Full bins ("Action needed") always come first.
2. Then nearly-full bins ("Nearly full").
3. Then normal bins.
4. Within each group, the highest fill level comes first.

This stays correct automatically — you never need to re-sort manually.

## Real-time browser notifications

Click **"Enable alerts"** in the top bar once to grant browser notification
permission (this uses the standard Notification API, so it works with zero
backend). From then on, the moment any bin crosses into "Nearly full" or
"Action needed", the app fires:

- an in-app toast (always, no permission needed), and
- a real OS-level push notification (if permission was granted) — this
  appears even if the browser tab isn't focused.

This logic lives in `checkAndNotify(bin, previousStatusKey)` in `app.js`.
Your real IoT pipeline doesn't need to do anything extra — as long as you
keep calling `updateBins()` with fresh sensor levels, notifications fire
automatically when a bin's status changes.

When you connect your real IoT backend, change:

```js
const DEMO_MODE = true;
```

to:

```js
const DEMO_MODE = false;
```

## Future IoT integration

Your backend only needs to send data in this format:

```json
[
  {"id":1,"level":72,"sensorOnline":true},
  {"id":2,"level":38,"sensorOnline":true}
]
```

Then call:

```js
updateBins(data);
```

You can connect this to:

- REST API / Spring Boot
- WebSocket
- MQTT → backend → browser
- Firebase Realtime Database / Firestore
- Node.js / Python backend

The UI already recalculates:

- Normal bins: 0–69%
- Nearly Full: 70–84%
- Action Needed: 85–100%
- Notification count
- KPI cards
- Bin table
- Priority alerts
- Location coverage
- Sensor network status

## Suggested real architecture

ESP32 + ultrasonic/ToF sensor
        ↓
Wi-Fi / MQTT
        ↓
Backend (Spring Boot / Node.js / Python)
        ↓
WebSocket or REST API
        ↓
EcoCampus frontend
        ↓
Notification + staff collection action

For production, the threshold values should ideally be configurable from the backend instead of hard-coded in the browser.
