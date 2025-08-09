# Mandarin Recorder - Render-ready

Simple Node.js app for recording Mandarin practice (WAV), with dashboard for instructors to listen and give grades/comments.

## Files
- `server.js` - Express backend (upload, list, grade)
- `public/` - frontend pages:
  - `index.html` - student recording page
  - `script.js` - client recording & upload logic
  - `dashboard.html` - instructor dashboard
  - `qrcode.html` - generates QR to the student page
- `db.json` - stores submissions & grades (created at runtime)
- `uploads/` - where WAV files are saved (ignored by git)

## Deploy to Render (free)
1. Create a GitHub repo and push all files (except `node_modules` and `uploads`).
2. Sign in to https://render.com and click **New > Web Service**.
3. Connect your GitHub repo, select the branch.
4. Set:
   - Build Command: `npm install`
   - Start Command: `npm start` (or `node server.js`)
   - Environment: Node
5. Deploy. Render will provide a public URL.

## Run locally
1. Install Node.js 18+
2. Install deps:
```bash
npm install
```
3. Start:
```bash
npm start
```
4. Open:
- Student page: `http://localhost:3000/index.html`
- QR page: `http://localhost:3000/qrcode.html`
- Dashboard: `http://localhost:3000/dashboard.html`

