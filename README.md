# GDG Event Companion

An open-source, mobile-first Progressive Web App (PWA) built for **Google Developer Groups (GDG)** events — featuring a crisp DevFest 2026 Neo-Brutalist aesthetic, offline schedule caching, personal agenda tracking, speaker directory, and QR-powered Quizzes & Raffles.

> **Are you an Event Organizer or Chapter Lead?**
> See **[ORGANIZER_GUIDE.md](ORGANIZER_GUIDE.md)** for complete setup, Git branching (`YYYY-event-name`), `event.json` configuration, the unlisted `#/organizer` studio, and live Stage Spinner (`#/spinner/:activityId`) instructions.

---

## Attendee User Guide

### 1. Browse the Conference Schedule (`Schedule` tab)
- **Single-Track or Multi-Track Views**: Automatically adapts to the event's rooms. On mobile, filter by room using the top pills; on desktop, view parallel tracks side-by-side.
- **Filter by Type**: Dynamic filter pills automatically adapt to the event's sessions (**All Types**, plus **Live Now** when active, and **Talks**, **Workshops**, **Keynotes**, **Breaks**, or **Raffles** when present — sessions can belong to multiple categories or none).
- **Spot the Live Session**: Currently active talks are highlighted with a bold blue border, an animated **● LIVE NOW** badge, and a remaining-minutes progress bar. Tap **Jump to Live** to scroll straight to what's happening on stage.
- **Session Details**: Tap any session card to open its dedicated detail page (`#/session/:id`) with the full abstract, topic tags, speaker bios, social links, and a **Share Session** button.

### 2. Explore the Speakers Directory (`Speakers` tab)
- Browse all event speakers in a clean card grid.
- Search by **speaker name**, **company**, **role**, or **talk title**.
- Tap any talk inside a speaker's card to read the full abstract, or tap the **heart icon** to bookmark it directly into your agenda.

### 3. Build Your Personal Lineup (`My Agenda` tab)
- Bookmark talks and workshops from **Schedule**, **Speakers**, or any **Session Detail** page.
- **Watch Time Calculator**: Automatically totals your saved sessions and watch time (e.g., `3h 45m`).
- **Conflict Detection**: Highlights overlapping time slots across different rooms so you never miss a talk.
- **Calendar Export**: Tap **Export Calendar (.ics)** to import your personal lineup into Google Calendar, Apple Calendar, or Outlook.

### 4. Join Quizzes & Raffles (`Engage` tab)
- Tap **Start Camera Scanner** and point your phone at any booth or stage QR code (or enter the code manually).
- Your participation ticket is recorded locally in **My Participations**, and a confirmation card will prompt you to tap **Open Form to Complete Entry**.
- **Important**: Always fill in your Full Name, Email, and answers in the Google Form to be eligible for the live draw. You can tap **Re-open Form ↗** anytime from your participations list.

### 5. Venue, Wi-Fi & Chapter Info (`Info` tab)
- View the venue street address and tap **Open in Google Maps** for directions.
- Copy the event Wi-Fi password in one tap (with reveal/hide privacy toggle), or tap **Show Wi-Fi QR** so someone next to you can scan and connect with their native phone camera.
- Explore the **Host Chapter Profile** card, organizer profiles (with LinkedIn links), and the event Code of Conduct.

### 6. Dark/Light Mode & Install as Mobile App (PWA)
- Toggle **Dark / Light Mode** anytime using the moon/sun button in the top-right header (saved per event).
- **Add to Home Screen**:
  - **Android (Chrome)**: Tap the browser menu (`⋮`) → **Add to Home screen** / **Install app**.
  - **iOS (Safari)**: Tap the Share button (`↑`) → **Add to Home Screen**.
  - Once installed, your schedule, agenda, and raffle tickets remain available even with spotty venue Wi-Fi.

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS
- **QR Scanning & Generation**: `html5-qrcode`, `qrcode`
- **Hosting**: Static build (`base: './'`) for **GitHub Pages**

---

## License

Licensed under the **Apache License 2.0** — Copyright 2026 **GDG Cloud Thessaloniki**. See [LICENSE](LICENSE) for full details.
