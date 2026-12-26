---
name: danilocloud.me
description: Glass over the portrait, quiet everywhere else. One type family, one blue.
colors:
  mist: "#edf1f5"
  white: "#ffffff"
  night: "#142030"
  steel: "#526071"
  light: "#c5d3e2"
  blue: "#1b4fa0"
  line: "#cbd4de"
  line-control: "#7a8796"
typography:
  fontFamily: "Mona Sans, system-ui, sans-serif"
  display: "600, width 116%, clamp(1.875rem, 1.35rem + 1.9vw, 3rem)"
  h2: "600, width 116%, clamp(1.75rem, 1.3rem + 1.7vw, 2.75rem)"
  body: "400, 1rem / 1.6"
rounded:
  photo: "32px"
  panel: "22px"
  project: "18px"
  button: "12px"
---

# Design

This file is the current reference. The study behind an earlier version is archived in
[`docs/archive/2026-09-02-redesign-analysis.md`](docs/archive/2026-09-02-redesign-analysis.md).

## The idea

The portrait is the opening: Danilo on the left, the bright windows on the right, and a
glass panel over the windows with the headline. The palette comes from that photo.
Everything after it is flat and quiet.

## Rules

- **Glass** belongs to the hero panel and the header, nowhere else. It needs an image
  behind it. Text on it is always `night`, never `steel`, because the photo runs from white
  to black. Without `backdrop-filter`, or with reduced transparency, both turn solid.
- **Cards** are for projects only: they are things you open, and the whole card is the link.
  They sit in a bento, by order in `data.json`: two columns, one, one, two. Any further
  project takes one column.
- **Diagrams**: each project shows one drawing of something its repository documents, in
  the lines and nodes of the homelab. They are HTML text, never blue, and not animated.
  They live in `PROJECT_DIAGRAMS` in `app.jsx`; a project without one is a plain card.
- **Type** is Mona Sans throughout, wide for headlines and normal for reading. No
  uppercase labels, no monospace, no single word styled differently in a headline.
- **Colour**: `blue` means something you can act on, or the current role. `night` as a
  background appears once, for the homelab.
- **Lines**: `line` is decorative. Anything that bounds a control uses `line-control` or
  darker, which clears 3:1.
- **Motion**: one unprompted movement, the hero text coming into focus. Everything else
  answers a hover. All of it stops under `prefers-reduced-motion`.

## Contrast

- `night` on `mist`: 14.47:1
- `steel` on `mist`: 5.66:1
- `blue` on `mist`: 6.92:1
- `light` on `night`: 10.78:1
- `line-control` on `mist`: 3.23:1

## Layout

- Content is left-aligned in a 1360px container.
- The layout changes at 1000px and 600px. Below 1000px the panel sits over the lower edge
  of the photo, clear of the face, and only the section links stay fixed while scrolling.
- Consecutive roles at one company, and consecutive certificates from one issuer, are
  grouped by `app.jsx`. Keep them adjacent in `data.json`.
