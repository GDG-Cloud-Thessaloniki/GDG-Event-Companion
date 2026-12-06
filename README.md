# GDG Event Companion

A mobile-first, offline-ready Progressive Web App (PWA) for **Google Developer Groups (GDG)** events — built with **React, TypeScript, Vite, and Tailwind CSS** in a DevFest 2026 Neo-Brutalist aesthetic.

Designed to be **fork-friendly** and **100% static**: customize a single JSON file (`public/data/event.json`) and push to `main` to deploy on **GitHub Pages**.

---

## Features

- **100% Data-Driven (`public/data/event.json`)**: Update event metadata, venue info, Wi-Fi credentials, rooms, sessions, and raffles without touching React code.
- **Dynamic Multi-Track Layout (1 to 3 Rooms)**:
  - `1` room: Automatically hides room selector pills and renders a clean single-track feed.
  - `2–3` rooms: Renders room filter pills on mobile and side-by-side track columns on desktop.
- **Live Session Tracking + Demo Mode**: Automatically highlights `LIVE NOW` sessions based on `event.date` and the device clock, plus a **Demo Live Time** toggle in the Info tab & desktop footer for pre-event testing.
- **My Agenda & Watch Time Calculator**: Bookmark sessions, calculate total watch time (`Xh Ym`), detect overlapping time conflicts, and export to `.ics` calendar files.
- **QR Raffle Scanner & Ticket History**: Client-side camera QR scanner (`jsQR`) with Google 4-color viewfinder brackets, manual code fallback (`GDG-RAFFLE-*` or codes from `event.json`), and `localStorage` persistence namespaced by `eventId`.
- **Organizer / Admin Helper Mode**: Built into the **Info** tab — includes a **Raffle QR Code Generator** (with PNG download & print poster support) and a live **`event.json` Editor & Validator**.
- **Offline PWA Support**: Includes `manifest.json` and a service worker (`sw.js`) for "Add to Home Screen" and offline schedule access.

---

## Quick Start (Local Development)

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

---

## How to Fork & Customize for Your GDG Chapter

### 1. Fork & Enable GitHub Pages
1. Click **Fork** on this repository.
2. Go to **Settings → Pages** in your forked repo and set **Source** to **GitHub Actions**.
3. Every push to `main` triggers `.github/workflows/deploy.yml` and deploys automatically to `https://<your-org>.github.io/<repo-name>/` (Vite is configured with `base: './'`).

### 2. Edit `public/data/event.json`
Open [`public/data/event.json`](public/data/event.json) (or use the built-in **Admin Helper Mode** in the **Info** tab to edit, validate, and download it):

- **`eventId`** *(required)*: Unique slug for your event (e.g. `"gdg-athens-build-with-ai-2026"`). All `localStorage` keys are namespaced by `eventId` so forked events never collide.
- **`eventName` / `eventYear` / `chapterName` / `location` / `date`**: Displayed in the sticky header and calendar exports (`date` must be `YYYY-MM-DD`).
- **`themePreset`**: `"devfest"` | `"build-with-ai"` | `"default"`.
- **`rooms` (1 to 3 items)**:
  ```json
  "rooms": [
    { "id": "main", "name": "Main Stage", "shortCode": "HALL A", "colorToken": "main" }
  ]
  ```
  - To run a single-track event (like **Build with AI**), keep only **1 room** in `rooms` and set all sessions' `roomId` to `"main"`.
  - To run 2 or 3 parallel tracks, add up to 3 objects to `rooms` (`colorToken`: `"main"`, `"workshop"`, `"break"`, or `"raffle"`).
- **`sessions`**: Array of talks, workshops, keynotes, breaks, and raffles (`type`: `"talk"` | `"workshop"` | `"keynote"` | `"break"` | `"raffle"`).
- **`raffles`**: Array of raffle draws with `code` (encoded into QR codes), `title`, `sponsor`, `prize`, `drawTime`, and `status` (`"active"` | `"completed"`).

### 3. Generate & Print Raffle QR Codes
1. Open the app and navigate to the **Info** tab.
2. Click **Open Tools** under **Admin Helper Mode**.
3. Select any raffle from `event.json` (or type a custom `GDG-RAFFLE-*` code) to generate its QR code.
4. Click **Download PNG** or **Print QR Poster** to place at sponsor booths or the registration desk.
