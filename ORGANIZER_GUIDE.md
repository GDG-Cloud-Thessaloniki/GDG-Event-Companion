# GDG Event Companion — Organizer & Administrator Guide

A complete handbook for GDG chapter leads and organizers to configure, brand, test, and deploy **GDG Event Companion** for any DevFest, Build with AI, or community meetup.

> **Ελληνική Σύνοψη (Greek Summary):**
> - Το `main` branch είναι το καθαρό engine template. Κάθε event ζει στο δικό του branch (π.χ. `devfest-2026`, `build-with-ai-2027`).
> - Όλο το περιεχόμενο (λογότυπο, αίθουσες, ομιλίες, ομιλητές, κληρώσεις) ελέγχεται από το `public/data/event.json`.
> - Για οπτική επεξεργασία χωρίς κώδικα, άνοιξε το κρυφό URL **`#/organizer`** (π.χ. `https://<org>.github.io/<repo>/#/organizer`), κάνε **Import `event.json`**, δοκίμασε το **Simulate Event Time**, εκτύπωσε τα **QR Codes** και κατέβασε το έτοιμο `event.json` για commit στο branch σου.

---

## 1. Architecture & Git Branching Strategy

This repository uses a **multi-branch event architecture** so one codebase powers multiple events without duplicating code:

| Branch | Purpose | GitHub Pages Deploy? |
| :--- | :--- | :--- |
| `main` | Clean core engine template (UI, PWA, routing, organizer tools). | Yes (on push) |
| `dev` | Active code development and experimental features. | **No** (excluded in `deploy.yml`) |
| `devfest-*` / `build-with-ai-*` | Dedicated event branches holding that event's `public/data/event.json` and `public/assets/`. | **Yes** (auto-deploys on push) |

### Launching a New Event Branch
```bash
git checkout main
git pull origin main
git checkout -b build-with-ai-2027
```

### Pulling Core Engine Updates into an Active Event Branch
```bash
git checkout build-with-ai-2027
git merge main
```

### Configuring GitHub Pages
1. In your GitHub repository, open **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions** (do **not** select *Deploy from a branch*).
3. Push to `main` or any `devfest-*` / `build-with-ai-*` branch. `.github/workflows/deploy.yml` will build `dist/` and publish it automatically.

---

## 2. Step-by-Step Event Setup (`public/data/event.json`)

Every detail of the app is driven by [`public/data/event.json`](public/data/event.json).

### Top-Level Metadata Reference

| Field | Example | Description |
| :--- | :--- | :--- |
| `eventId` | `"gdg-cloud-thessaloniki-devfest-2026"` | Unique slug used to namespace all `localStorage` keys (Agenda bookmarks, Raffle tickets, Theme, Demo Time). **Always change this for a new event** so attendees' saved data from past events never collides. |
| `eventName` | `"DevFest"` | Event brand name shown in the header and browser title. |
| `eventYear` | `"2026"` | Year badge shown in the header and `.ics` calendar export. |
| `chapterName` | `"GDG Cloud Thessaloniki"` | Chapter identity shown in header, footer, Info tab, and `<title>`. |
| `location` | `"OK!Thess"` | Venue name pill in the header and Info screen. |
| `venueAddress` | `"Komotinis 2, Thessaloniki 546 55"` | Full street address displayed on the Venue card in the Info tab. |
| `googleMapsUrl` | `"https://maps.google.com/?q=OK!Thess"` | Direct Google Maps link for the **"Open in Google Maps"** button in the Info tab. |
| `date` | `"2026-12-12"` | Event date in `YYYY-MM-DD` format (used for **LIVE NOW** detection). |
| `timezone` | `"Europe/Athens"` | Optional IANA timezone (defaults to `"Europe/Athens"`). Ensures **LIVE NOW** highlights match the venue clock even if an attendee's device is set to another timezone. |
| `logoUrl` | `"./assets/logo.svg"` | Path or URL to your chapter/event logo (`.png`, `.jpg`, `.svg`, `.webp`). |
| `themePreset` | `"devfest"` | `"devfest"` \| `"build-with-ai"` \| `"default"`. |
| `chapter` | `{ name, logoUrl, description, socials }` | Drives the **Host Chapter Profile Card** on the public Info screen (supports `website`, `linkedin`, `instagram`, `github` pill links). |

---

## 3. Managing Rooms (1 to 3 Tracks)

The schedule layout automatically adapts to `rooms.length`:

- **1 Room (`rooms.length === 1`)**: Room filter pills are hidden on both mobile and desktop. The room name appears in the schedule subheader above a focused single-column timeline.
- **2–3 Rooms (`rooms.length > 1`)**: Mobile displays room filter pills (`All Rooms` + each room); desktop (`md:` and up) displays side-by-side track columns.

### Single-Room Example (e.g., Build with AI)
```json
"rooms": [
  {
    "id": "main",
    "name": "Main Auditorium",
    "shortCode": "HALL A",
    "colorToken": "main"
  }
]
```

### Multi-Room Example (Main + 2 Workshop Labs)
```json
"rooms": [
  { "id": "main", "name": "Track@DevFest (Main)", "shortCode": "HALL A", "colorToken": "main" },
  { "id": "workshop1", "name": "Workshops Room 1", "shortCode": "LAB 01", "colorToken": "workshop" },
  { "id": "workshop2", "name": "Workshops Room 2", "shortCode": "LAB 02", "colorToken": "break" }
]
```
Available `colorToken` values: `"main"` (Pastel Blue), `"workshop"` (Pastel Green), `"break"` (Pastel Yellow), `"raffle"` (Pastel Red).

---

## 4. Adding Speakers, Photos & Descriptions

Store speaker headshots inside a year/event-scoped folder so multiple event branches stay cleanly organized:

```text
public/assets/speakers/<eventId>/<speaker-name>.jpg
```

For example: `public/assets/speakers/devfest-thessaloniki-2026/eleni-papadopoulou.jpg`, referenced in `public/data/event.json` as:
```json
"avatarUrl": "./assets/speakers/devfest-thessaloniki-2026/eleni-papadopoulou.jpg"
```

- **Local Photo Preview in `#/organizer`**: In the **Sessions & Speakers** tab, use **Preview Local Photo** to test a local image before committing the `.jpg`/`.png` file to Git.
- **Automatic Initials Fallback**: If `avatarUrl` is empty `""` or fails to load offline, the app renders a Neo-Brutalist circular initials badge in Google pastel colors.
- **Dedicated Session Detail Screen (`#/session/:id`)**: Clicking any session card opens `#/session/:id`, which renders:
  - Multi-paragraph `abstract` (separate paragraphs with `\n\n`).
  - Topic `tags`.
  - Full speaker profile cards with `name`, `role`, `company`, `bio`, and optional `socials` (`github`, `linkedin`, `x`, `website`).

---

## 5. Using the Hidden `#/organizer` Workspace

The Organizer Studio is **unlisted**—there are no admin links in the public attendee UI.

1. **Open the Workspace**: Navigate directly to `https://<your-org>.github.io/<repo-name>/#/organizer` (or `http://localhost:5173/#/organizer`).
2. **Import `event.json`**: Click **Import `event.json`** to load an existing file from disk (or edit the currently deployed `event.json` that loads by default). Schema errors are highlighted immediately.
3. **Edit Visually**:
   - **Event & Branding**: Update metadata, `timezone`, and test local logo files.
   - **Rooms (1–3)**: Add, rename, recolor, or remove tracks.
   - **Sessions & Speakers**: Add, reorder (`↑` / `↓`), edit, or delete sessions and speaker profiles.
   - **Raffles & QR Sheet**: Add sponsor raffles and click **Print QR Sheet** to print high-contrast QR cards for registration desks and sponsor booths.
4. **Simulate Event Time & Preview (Organizer-Only)**:
   - Attendees never see debug or time-simulation controls in the public UI.
   - Toggle **Simulate Event Time** inside `#/organizer` to test `10:45`, `11:30`, `14:15`, etc.
   - Click **Preview Live in App** to temporarily store your draft in `sessionStorage` and verify **LIVE NOW** highlights, progress bars, and **Jump to Live** across the app. Click **Exit Preview Mode** in the top banner when done.
5. **Download & Commit**: Click **Download `event.json`**, replace `public/data/event.json` in your event branch, and push to GitHub.

---

## 6. Customizing Logo & Automatic Favicon

1. Drop your event logo into `public/assets/logo.png` (or `.svg` / `.webp` / `.jpg` of **any resolution or aspect ratio**).
2. Set `"logoUrl": "./assets/logo.png"` in `public/data/event.json`.
3. **Header Scaling**: The header constrains the logo to `max-height: 36px` on mobile and `44px` on desktop (`width: auto`, `object-fit: contain`) so wide or tall logos never break the layout.
4. **Automatic 64×64 Favicon**: `useDynamicFavicon` draws `logoUrl` onto an offscreen `64×64` HTML5 `<canvas>` (preserving aspect ratio inside a Neo-Brutalist badge) and updates `<link rel="icon">`, `<link rel="apple-touch-icon">`, and `document.title` (`${eventName} ${eventYear} | ${chapterName}`).
