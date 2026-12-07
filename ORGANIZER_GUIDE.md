# GDG Event Companion — Organizer & Administrator Manual

Complete guide for GDG chapter leads, organizers, and developers covering local development, Git branching (`YYYY-event-name`), `event.json` configuration, `#/organizer` visual editing, and running live stage draws (`#/spinner/:activityId`).

---

## 1. Local Development & Testing Setup

Prerequisites: **Node.js 20+** and **npm**.

```bash
# 1. Clone the repository
git clone https://github.com/GDG-Cloud-Thessaloniki/GDG-Event-Companion.git
cd GDG-Event-Companion

# 2. Install dependencies
npm install

# 3. Start local dev server (hot reload)
npm run dev
# Open http://localhost:5173/ (and http://localhost:5173/#/organizer for the Organizer Studio)

# 4. Build & preview the exact production bundle locally
npm run build
npm run preview
```

---

## 2. Git Branching Convention (`YYYY-event-name`)

This repository uses a **multi-branch event architecture** so one clean engine powers every conference and meetup:

| Branch | Purpose | Auto-Deploys to GitHub Pages? |
| :--- | :--- | :--- |
| `main` | Clean core engine template (UI, PWA, routing, organizer tools). | Yes (on push) |
| `dev` | Active feature development & testing. | **No** (excluded in `deploy.yml`) |
| `2026-devfest`, `2027-build-with-ai` | Chronological event branches (`YYYY-event-name`) holding that event's `public/data/event.json` and `public/assets/`. | **Yes** (`20*-*` matches `.github/workflows/deploy.yml`) |

### Create a New Event Branch from `main`
```bash
git checkout main
git pull origin main
git checkout -b 2027-build-with-ai
```

### Pull Engine Updates from `main` into an Active Event Branch
```bash
git checkout 2027-build-with-ai
git merge main
```

### Configure GitHub Pages Deployment
1. Open your repository on GitHub → **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions** *(never select "Deploy from a branch", or Vite's unbuilt `/src/main.tsx` will 404)*.
3. Open **Settings → Environments → `github-pages`** and configure **Deployment branches and tags**:
   - **Recommended for live events:** Select **Selected branches and tags** and add **`20*-*`** (or your specific active branch like **`2026-devfest`**), removing `main`. That way, pushing engine updates to `main` will **never** overwrite your live event site!
   - **Alternative:** Select **All branches** / **No restriction** if you want both `main` and `20*-*` branches to deploy (whichever branch is pushed last becomes the live site).
4. Push to your event branch (`20*-*`):
   ```bash
   git push -u origin 2026-devfest
   ```
   *(You can also trigger a deploy manually anytime via **Actions → Deploy to GitHub Pages → Run workflow → Use workflow from: `2026-devfest`**.)*
   *(If pushing changes to `.github/workflows/deploy.yml` with a Personal Access Token, ensure the token has the **`workflow`** scope, or push via SSH.)*

---

## 3. Configuring `public/data/event.json` & Assets

All event content is loaded dynamically from [`public/data/event.json`](public/data/event.json).

### Top-Level Metadata Reference

| Field | Example | Purpose |
| :--- | :--- | :--- |
| `eventId` | `"gdg-cloud-thessaloniki-devfest-2026"` | **Required.** Namespaces all `localStorage` keys (Agenda, Participations, Theme, Spinner pools) so different events never collide. |
| `eventName` | `"DevFest"` | Event brand name shown in the header pill, footer, and `<title>`. |
| `eventYear` | `"2026"` | Year shown alongside `eventName`. |
| `chapterName` | `"GDG Cloud Thessaloniki"` | Primary title next to the header logo and inside `{ chapterName }` in the footer. |
| `location` | `"OK!Thess"` | Short venue name. |
| `venueAddress` | `"Komotinis 2, Thessaloniki 546 55"` | Full street address displayed in the **Info** tab. |
| `googleMapsUrl` | `"https://maps.google.com/?q=OK!Thess"` | Powers the **"Open in Google Maps"** CTA button in the **Info** tab. |
| `date` | `"2026-12-12"` | Event date (`YYYY-MM-DD`) used for **LIVE NOW** detection. |
| `timezone` | `"Europe/Athens"` | IANA timezone (defaults to `"Europe/Athens"`) so **LIVE NOW** matches the venue clock. |
| `logoUrl` | `"./assets/logo.svg"` | **Event Logo** (e.g., DevFest or Build with AI logo). Controls the **top-left Header logo**, `64×64` browser favicon, `192×192` Apple/PWA Home Screen icon, and `#/organizer` preview. |
| `themePreset` | `"devfest"` | `"devfest"` \| `"build-with-ai"` \| `"default"`. |
| `chapter` | `{ name, logoUrl, description, socials }` | Drives the **Host Chapter** card in the **Info** tab (`chapter.logoUrl` is used exclusively in the Info tab Chapter Profile Card, falling back to `logoUrl` if empty). |
| `info.organizers` | `[{ name, role, avatarUrl, linkedinUrl }]` | Renders organizer cards in the **Info** tab with circular photos (Google-colored initials fallback) and clickable **LinkedIn** pill links. |
| `info.wifi` | `{ ssid, password, security }` | Drives the **Event Wi-Fi** card in the **Info** tab with masked password reveal, one-tap copy, and a dynamic **Show Wi-Fi QR** (`WPA` \| `WEP` \| `nopass`, default `WPA`) for peer-to-peer phone camera scanning. |

### Separate Event Logo (`logoUrl`) vs. Chapter Logo (`chapter.logoUrl`) & Dynamic PWA Icon
- **`logoUrl` (Event Logo):** Drop any PNG, JPG, SVG, or WebP event logo into `public/assets/` (e.g., `public/assets/2026-devfest.png`) and set `"logoUrl": "./assets/2026-devfest.png"`. It powers the **top-left Header logo** (scaled to `max-height: 36px` mobile / `44px` desktop), and `useDynamicFavicon` draws it onto offscreen `64×64` and `192×192` `<canvas>` badges to dynamically update `<link rel="icon">`, `<link rel="apple-touch-icon">`, the PWA `<link rel="manifest">` blob, and `document.title` (`${eventName} ${eventYear} | ${chapterName}`). On mobile (`< 640px`), `chapterName` text is hidden to prevent truncation, showing only the Event Logo + Event Pill (`DevFest 2026`).
- **`chapter.logoUrl` (Chapter Logo):** Rendered exclusively in the **Host Chapter** card on the public **Info** tab (falls back to `logoUrl` if `chapter.logoUrl` is empty).

### Year-Based Speaker Photos (`public/assets/speakers/<eventId>/`)
Store speaker headshots inside an event-scoped folder:
```text
public/assets/speakers/2026-devfest/eleni-papadopoulou.jpg
```
Reference them in `event.json` with relative paths:
```json
"avatarUrl": "./assets/speakers/2026-devfest/eleni-papadopoulou.jpg"
```
If `avatarUrl` is empty or fails to load offline, `SpeakerAvatar` automatically renders a crisp Google-colored initials badge.

### Single-Room vs. Multi-Room & Dynamic Type Filters
- **1 Room (`rooms.length === 1`)**: Room filter pills are hidden on both mobile and desktop; the room name appears in the schedule subheader above a focused single-column timeline.
- **2–3 Rooms (`rooms.length > 1`)**: Mobile shows room filter pills (`All Rooms` + rooms); desktop shows side-by-side track columns (`colorToken`: `"main"`, `"workshop"`, `"break"`, `"raffle"`).
- **Dynamic Multi-Type Session Filter Pills (`types` array)**: Each session supports `"types": [...]` (e.g., `["break", "raffle"]` so a lunch/raffle break appears under both `Breaks` and `Raffles`) or `"types": []` (**None** — shown in `All Types` with no category badge). Legacy `"type": "..."` strings remain supported. The Schedule view automatically generates category pills (`Talks`, `Workshops`, `Keynotes`, `Breaks`, `Raffles`) **only** for types present in `sessions` (plus `Live Now` when active).

---

## 4. Using the Hidden `#/organizer` Workspace

`#/organizer` is **unlisted**—there are no admin or organizer links anywhere in the public attendee UI.

Open it directly at:
```text
https://<your-org>.github.io/<repo-name>/#/organizer
```
*(or `http://localhost:5173/#/organizer` locally)*

### Workflow
1. **Load / Import**: Pre-loads the active `public/data/event.json`, or click **Import `event.json`** to upload a file from disk with schema validation.
2. **Edit Visually**:
   - **Event & Branding**: Edit metadata, Venue Address, Google Maps URL, Host Chapter profile/socials, and test local logo files with live Header + `64×64` Favicon previews.
   - **Rooms**: Add, edit, or remove 1–3 tracks.
   - **Sessions & Speakers**: Add, reorder (`↑`/`↓`), edit, or delete sessions, speaker bios, and test speaker photos with **Preview Local Photo**.
3. **Simulate Event Time & Preview (Organizer-Only)**:
   - Turn on **Simulate Event Time** inside `#/organizer` (e.g., `11:30` or `14:15`) and click **Preview Live in App**.
   - Your draft is stored temporarily in `sessionStorage` so you can verify **LIVE NOW** cards, progress bars, and **Jump to Live** without exposing debug controls to attendees. Click **Exit Preview Mode** in the top banner when done.
4. **Export `event.json`**: Click **Download `event.json`**, replace `public/data/event.json` in your branch, and commit to Git.
5. **Tagged Quizzes & Raffles Backup (`Export Activities` / `Import Activities`)**:
   - Export `${eventId}-activities.json` (preserves `exportedAt`, `eventId`, `chapterName`, `eventName`, and each item's `RAFFLE` / `QUIZ` tag and `formUrl`).
   - Import accepts either a standalone `*-activities.json` backup or extracts `activities` from a full `event.json`.

---

## 5. Running Stage Raffles & Quizzes (`#/spinner/:activityId`)

### Pre-Event Checklist
1. **Create Google Forms**: For each quiz or raffle, create a Google Form with **Full Name** and **Email** fields (and enable *Limit to 1 response* in Google Forms settings).
2. **Configure Activities in `#/organizer`**: Add each activity under **Quizzes & Raffles** with its `type` (`quiz` or `raffle`), `code`, `title`, `sponsor`, `prize`, and `formUrl`.
3. **Print QR Sheet**: Click **Print QR Sheet** (`@media print`) to print high-contrast booth/slide QR cards encoding each activity's `code`.
4. **Pre-Load CSV Pools**: Export responses from Google Forms as `.csv` and click **Import CSV** directly on each Activity Card in `#/organizer`.
   - The parser handles quoted fields, auto-detects `Full Name` / `Name` / `Ονοματεπώνυμο` and `Email`, deduplicates by email, and saves each pool independently in `localStorage`.
   - The card badge updates to `Ready: X participants • Y winners`.

### Live On-Stage Draw
1. Click **Launch Stage Spinner ↗** on any Activity Card to open `#/spinner/:activityId` in a dedicated projector tab.
2. **Projector Privacy**: Emails are **Hidden** by default (`Emails Hidden`) so only Full Names appear on the big screen. Toggle **Show/Hide Emails** only if needed for verification.
3. **Switch Draws**: Use the top-bar dropdown to switch between any pre-loaded Raffle or Quiz without leaving the stage tab.
4. **Spin**: Click **SPIN** (or press **`Spacebar`**). Winners are automatically removed from the remaining pool and added to the **Winners** panel.
5. **Absentee Handling**: If a winner isn't in the room, click **Absent / Re-spin** to move them to the `Absent` list and immediately draw a replacement.
6. **Export Results**: Click **Export Winners (.csv)** in the Winners panel after the draw.
