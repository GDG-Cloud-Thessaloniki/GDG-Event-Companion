---
name: "DevFest 2026 Neo-Brutalist"
description: "A neo-brutalist developer aesthetic inspired by the GDG DevFest 2026 Brand Guide, combining crisp 1.5px borders, pill-shaped tags, code-glyph accents, and Google's four core colors with pastel track fills."
---

## Overview

DevFest 2026 Neo-Brutalist is a crisp, high-contrast conference companion system built for Google Developer Groups (GDG) events such as DevFest Thessaloniki 2026 and Build with AI. Designed for developers, speakers, and organizers, it balances playful geometric energy with utilitarian schedule clarity.

The visual language pairs tactile `1.5px` solid borders and pill-shaped controls with subtle developer code-glyph accents (`{ }`, `//`, `< >`, `*`), generous whitespace, and color-coded track badges that remain scannable in both bright venue halls (Light Mode) and dimly lit auditoriums (Dark Mode).

## Colors

The palette anchors on Off-White (`#F0F0F0`) and Pure White (`#FFFFFF`) surfaces framed by Deep Charcoal (`#1E1E1E`) borders in Light Mode, shifting to `#121212` and `#1E1E1E` with `#3C4043` borders and desaturated high-contrast track badges in Dark Mode. Google's four core colors (`#4285F4`, `#34A853`, `#F9AB00`, `#EA4335`) serve as structural accents, status indicators, and QR scanner framing.

```yaml
colors:
  google-blue: "#4285F4"
  google-green: "#34A853"
  google-yellow: "#F9AB00"
  google-red: "#EA4335"
  light:
    canvas: "#F0F0F0"
    on-canvas: "#1E1E1E"
    surface: "#FFFFFF"
    on-surface: "#1E1E1E"
    surface-container: "#F7F7F7"
    on-surface-variant: "#5F6368"
    outline: "#1E1E1E"
    outline-subtle: "#D2D5DA"
    primary: "#1E1E1E"
    on-primary: "#FFFFFF"
    track-main: "#C3ECF6"
    on-track-main: "#1E1E1E"
    track-workshop: "#CCF6C5"
    on-track-workshop: "#1E1E1E"
    track-break: "#FFE7A5"
    on-track-break: "#1E1E1E"
    track-raffle: "#F8D8D8"
    on-track-raffle: "#1E1E1E"
  dark:
    canvas: "#121212"
    on-canvas: "#F0F0F0"
    surface: "#1E1E1E"
    on-surface: "#F0F0F0"
    surface-container: "#262626"
    on-surface-variant: "#B0B3B8"
    outline: "#3C4043"
    outline-subtle: "#2F3134"
    primary: "#F0F0F0"
    on-primary: "#121212"
    track-main: "#1A3A4A"
    on-track-main: "#C3ECF6"
    track-workshop: "#1B3B24"
    on-track-workshop: "#CCF6C5"
    track-break: "#3D3112"
    on-track-break: "#FFE7A5"
    track-raffle: "#421F21"
    on-track-raffle: "#F8D8D8"
```

## Typography

A three-role Google Fonts pairing keeps the developer character sharp: **Space Grotesk** for display headings and session titles, **Geist** for readable UI copy and abstracts, and **Space Mono** for time slots, ticket IDs, and decorative code glyphs (`{ }`, `//`). All time slots and counters use `tabular-nums` so schedules align cleanly.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.25px
  title-md:
    fontFamily: "Space Grotesk"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Geist"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Geist"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Space Grotesk"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Space Grotesk"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Space Mono"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Space Mono"
    fontSize: 11px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.25px
```

## Layout & Spacing

Mobile views (`390px`) use a single-column vertical flow with `16px` horizontal page padding, a sticky top header, and a fixed `64px` bottom navigation dock (`80px` bottom clearance on `<main>`). Desktop and registration-desk views (`1440px`) expand into a 3-column track grid beside a `340px` quick-access side panel for My Agenda and QR Raffle status, anchored by a persistent top navigation bar.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy is established through **bold crisp `1.5px` solid borders** (`border-[1.5px]`) and tonal surface contrast rather than soft drop shadows or glassmorphism. Cards sit flat on the canvas with an optional `2px` hard neo-brutalist offset shadow (`shadow-[2px_2px_0px_#1E1E1E]`) reserved only for active primary CTAs and featured summary cards. Never use `backdrop-blur`.

## Shapes

Cards and modal sheets use friendly, structured `16px` (`lg`) and `20px` (`xl`) rounded corners, while track filters, room badges, status tags, and location indicators use `9999px` (`full`) pill shapes.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel crisp and tactile. Button presses and favourite heart toggles snap within `120ms`, while bottom-sheet session modals slide in smoothly over `220ms` with a decelerating curve. Respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and color.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is **clear, developer-friendly, and concise**. Headings and buttons use Title Case or concise verb phrases (`Add to My Agenda`, `Export Schedule`, `Redeem Code`). Time slots use 24-hour format (`10:45 - 11:30`), durations use `Xh Ym` (`3h 15m Watch Time`), and empty states use warm `{ }` developer humor without clutter.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
