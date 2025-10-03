# TripTakerz — Passport & Visa Tracker

A clean, professional web app to track passports, visa cases, and invoices. Works **offline** on a single computer (Local Mode) or **multi-user** on your LAN/office using a tiny Node.js server (Team Mode).

## Quick Start (Local Mode — Single Computer)
1. Open `index.html` in your browser (Chrome/Edge).
2. Everything is saved to your browser only (LocalStorage). No server needed.
3. Use **Export CSV** to back up, **Import JSON** to restore.

## Team Mode (Multi-user / LAN)
1. Install Node.js (v18+ recommended).
2. In a terminal:
   ```bash
   cd /mnt/data/triptakerz-tracker
   npm install
   npm start
   ```
   The server starts at `http://localhost:5173` and stores data in `data/cases.json` (auto-created).
3. On each team member's computer:
   - Open `index.html` (double-click).
   - In the header, set **Mode** to `Team Mode (Server)`.
   - Enter your server URL (e.g. `http://YOUR_PC_IP:5173`) and click **Save**.  
     > Tip: Find your PC's IP with `ipconfig` (Windows) or `ifconfig` (Mac/Linux). Ensure your firewall allows inbound on the chosen port.

## Features
- Beautiful light/dark themes
- Search, filter by stage, sort by newest/oldest/name
- CSV export, JSON import
- Printable **Receipt**, **Visa Summary**, and **Invoice** with QR code
- Team Mode API: `GET/POST/PUT/DELETE /api/cases`
- Zero build tools; pure HTML/CSS/JS

## Customizing
- Replace `assets/logo.svg` with your own.
- Company info is in `app.js` → `companyBlock()`.

## Data Safety
- Local Mode: kept in your browser storage (file: `LocalStorage`).
- Team Mode: stored in `data/cases.json` on the server host. Back up this file regularly.

---

© TripTakerz • All rights reserved
