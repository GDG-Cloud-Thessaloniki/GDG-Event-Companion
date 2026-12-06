# GDG Event Companion

A mobile-first, offline-ready Progressive Web App (PWA) for **Google Developer Groups (GDG)** events — built with **React, TypeScript, Vite, and Tailwind CSS** in a DevFest 2026 Neo-Brutalist aesthetic.

Designed for **multi-branch GitHub Pages hosting** and **zero-code event customization** via `public/data/event.json`.

---

## Features

- **100% Data-Driven (`public/data/event.json`)**: Configure `chapterName`, `eventName`, `eventYear`, `location`, `logoUrl`, venue info, Wi-Fi credentials, rooms, sessions, speakers, and raffles without touching React code.
- **Any-Resolution Logo & Automatic Favicon**: Drop any PNG, JPG, SVG, or WebP logo into `public/assets/` and set `logoUrl`. The header scales it responsively (`36px` mobile / `44px` desktop) while `useDynamicFavicon` draws a `64x64` PNG favicon and updates `document.title` (`${eventName} ${eventYear} | ${chapterName}`).
- **Dedicated Session & Speaker Detail Screen (`#/session/:id`)**: Hash-routed detail pages with deep-link sharing, browser Back button support, multi-paragraph abstracts, topic tags, speaker photos (with Google-color initials fallback), bios, and social links.
- **Dynamic Multi-Room Schedule (1 to 3 Rooms)**:
  - `1` room: Automatically hides room selector pills and renders a single-track timeline.
  - `2–3` rooms: Renders room filter pills on mobile and side-by-side columns on desktop.
- **My Agenda & Watch Time Tracker**: Bookmark sessions, calculate total watch time (`Xh Ym`), detect overlapping time conflicts, and export `.ics` calendar files.
- **QR Raffle Scanner (`html5-qrcode`)**: Camera QR scanner with Google 4-color corner brackets, manual code fallback (`GDG-RAFFLE-*` or codes from `event.json`), and `localStorage` persistence namespaced by `eventId`.
- **Organizer Tools (Info Tab)**: Built-in **Raffle QR Code Generator** (PNG download & print poster) + **Visual & Raw JSON Editor/Validator** with live logo/favicon preview.

---

## Multi-Branch GitHub Pages Workflow

This repository uses a clean multi-branch architecture:

- **`main`**: Core engine template. Keep generic improvements, bug fixes, and UI updates here.
- **`dev`**: Active development & testing branch (excluded from automatic GitHub Pages deployment).
- **`devfest-*` / `build-with-ai-*`** (e.g. `devfest-2026`, `build-with-ai-2027`): Dedicated event branches. Pushing to `main` or any `devfest-*` / `build-with-ai-*` branch (or running `workflow_dispatch`) triggers `.github/workflows/deploy.yml` and deploys to GitHub Pages.

### Launching a New Event Branch
1. Branch from `main`:
   ```bash
   git checkout main
   git pull
   git checkout -b build-with-ai-2027
   ```
2. Drop your event logo into `public/assets/logo.png` (any resolution or aspect ratio).
3. Update `public/data/event.json` (set `"logoUrl": "./assets/logo.png"`, a unique `"eventId"`, your `"chapterName"`, `"rooms"`, `"sessions"`, and `"raffles"`).
4. Commit and push:
   ```bash
   git push -u origin build-with-ai-2027
   ```
5. In **GitHub → Settings → Pages**, ensure **Source** is set to **GitHub Actions**.

---

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
