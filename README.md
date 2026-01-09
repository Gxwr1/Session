# Mini Chanting Chat — Local Network

**What it is**
A simple local-network chat for college rooms with two roles:
- **Organizer** (Host) — logs in with any username + password `@Aiml`. Can pause/resume chat.
- **Attendee** — logs in with name only. Can send messages and images when chat is active.

**Features**
- Real-time messages using Socket.io
- Organizer messages highlighted in golden color
- Freeze (pause) chat: attendees can only send 3 quick messages
- Image/screenshot upload (stored in `res/uploads`)
- Messages kept in memory until server restart (no DB)

**Run locally**
1. Install Node (v14+ recommended)
2. In this project folder, run:
```bash
npm install
npm start
```
3. Open in browser:
- Organizer: `http://localhost:3000/organizer.html`
- Attendee: `http://localhost:3000/attendee.html`

To allow others on the same Wi‑Fi/hotspot to join, find your machine's local IP (e.g., `192.168.1.5`) and share:
`http://192.168.1.5:3000/attendee.html`

**File uploads**
Uploaded images are saved to `res/uploads` and served from `/res/uploads/<filename>`.

**Notes**
- Messages and uploads persist on disk for images; messages persist in memory until the server restarts.
- No authentication beyond the simple organizer password (`@Aiml`) is implemented — this is intended as a lightweight local tool.