# GDG Event Companion

A mobile-first, offline-ready Progressive Web App (PWA) for **Google Developer Groups (GDG)** events — built with **React, TypeScript, Vite, and Tailwind CSS** in a DevFest 2026 Neo-Brutalist aesthetic.

Designed for **multi-branch GitHub Pages hosting** and **zero-code event customization** via `public/data/event.json`.

> **Organizers & Chapter Leads:** Read the full step-by-step handbook in **[ORGANIZER_GUIDE.md](ORGANIZER_GUIDE.md)** (includes Git branching commands, `event.json` schema reference, speaker/logo setup, and `#/organizer` instructions).

---

## Features

- **100% Data-Driven (`public/data/event.json`)**: Configure `chapterName`, `eventName`, `eventYear`, `location`, `venueAddress`, `googleMapsUrl`, `logoUrl`, `chapter` profile & socials, venue Wi-Fi, rooms, sessions, speakers (`public/assets/speakers/<eventId>/`), and raffles without touching React code.
- **Any-Resolution Logo & Automatic Favicon**: Drop any PNG, JPG, SVG, or WebP logo into `public/assets/` and set `logoUrl`. The header scales it responsively (`36px` mobile / `44px` desktop) while `useDynamicFavicon` draws a `64×64` PNG favicon and updates `document.title` (`${eventName} ${eventYear} | ${chapterName}`).
- **Dedicated Session & Speaker Detail Screen (`#/session/:id`)**: Hash-routed detail pages with deep-link sharing, browser Back button support, multi-paragraph abstracts, topic tags, speaker photos (with Google-color initials fallback), bios, and social links.
- **Dynamic Multi-Room Schedule (1 to 3 Rooms)**:
  - `1` room: Automatically hides room selector pills and renders a single-track timeline.
  - `2–3` rooms: Renders room filter pills on mobile and side-by-side columns on desktop.
- **My Agenda & Watch Time Tracker**: Bookmark sessions, calculate total watch time (`Xh Ym`), detect overlapping time conflicts, and export `.ics` calendar files.
- **QR Raffle Scanner (`html5-qrcode`)**: Camera QR scanner with Google 4-color corner brackets, manual code fallback (`GDG-RAFFLE-*` or codes from `event.json`), and `localStorage` persistence namespaced by `eventId`.
- **Unlisted Organizer Studio (`#/organizer`)**: Hidden from public attendee navigation. Provides a full local Import → Visual Edit → Live Preview (`sessionStorage`) → Export `event.json` + Printable Raffle QR Sheet workflow.

---

## Hidden Organizer Workflow (`#/organizer`)

No admin or organizer links appear in the public attendee UI. To open the Organizer Studio, navigate directly to:

```text
https://<your-org>.github.io/<repo-name>/#/organizer
```
*(or `http://localhost:5173/#/organizer` during local development)*

### Step-by-Step Workflow
1. **Import**: The studio loads the active `public/data/event.json` automatically, or click **Import `event.json`** to upload an existing file from your computer (with schema validation).
2. **Visual Edit**:
   - **Event & Branding**: Update `eventId`, `chapterName`, `eventName`, `eventYear`, `location`, `venueAddress`, `googleMapsUrl`, `date`, `timezone`, `chapter` profile/socials, and test any `logoUrl` or local image upload with live Header + `64×64` Favicon previews.
   - **Rooms (1–3)**: Add, edit, or remove tracks.
   - **Sessions & Speakers**: Add, reorder, edit, or delete sessions and speaker profiles (`name`, `role`, `company`, `avatarUrl` using `./assets/speakers/<eventId>/speaker.jpg`, `bio`).
   - **Raffles & QR Sheet**: Manage raffles and click **Print QR Sheet** to print high-contrast booth QR cards.
3. **Simulate & Preview**: Use **Simulate Event Time** inside `#/organizer` and click **Preview Live in App** to test `LIVE NOW` highlights in `sessionStorage` without exposing debug tools to attendees.
4. **Download**: Click **Download `event.json`** to save the formatted JSON file locally.
5. **Commit to Branch**: Replace `public/data/event.json` in your event branch and push to GitHub.

---

## Multi-Branch GitHub Pages Workflow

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
3. Edit `public/data/event.json` (manually or via `#/organizer`) and commit it to the branch.
4. Push to GitHub:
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

---

## License

Licensed under the **Apache License 2.0** — Copyright 2026 **GDG Cloud Thessaloniki**. See [LICENSE](LICENSE) for full details.
