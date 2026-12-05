---
name: Lumos
description: A visual assistant for people who are blind or have low vision, designed for a screen reader first.
colors:
  lamp-amber-ink: "#8a4b00"
  lamp-amber-deep: "#6d3b00"
  lamp-glow: "#fbe8c8"
  warm-paper: "#fbf8f1"
  card: "#ffffff"
  paper-sunken: "#f1ebdf"
  ink: "#1c1a16"
  ink-muted: "#4d473d"
  rule: "#d9d1c1"
  rule-strong: "#8a8070"
  night: "#12100c"
  night-card: "#1c1914"
  night-ink: "#f6efe2"
  night-ink-muted: "#cfc4b0"
  night-amber: "#ffb547"
typography:
  display:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2rem, 6vw, 2.75rem)"
    fontWeight: 700
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
  title:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
  body:
    fontFamily: "Atkinson Hyperlegible Next, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  md: "0.75rem"
  lg: "1.125rem"
  full: "999px"
spacing:
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.5rem"
  "6": "2rem"
  "7": "3rem"
components:
  button-primary:
    backgroundColor: "{colors.lamp-amber-ink}"
    textColor: "{colors.card}"
    rounded: "{rounded.md}"
    height: "3.5rem"
  button-primary-hover:
    backgroundColor: "{colors.lamp-amber-deep}"
  button-scene:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "3.5rem"
  answer-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "1rem"
---

# Design System: Lumos

Lumos is built on S-System (`StreamingResponse`, `ConfidenceIndicator`, buttons
and fields); this world sets their variables on `.ss-root` in
`src/app/globals.css`.

## Overview

**Creative North Star: "The Reading Lamp" (A Luminária de Leitura)**

Lumos is a lamp held over the thing you need to read: warm light on what
matters, no glare, nothing else in the room lit up. By day it is deep ink on
warm paper; by night, amber light on near-black, for eyes that tire in glare.
The interface is built for TalkBack and VoiceOver first and for the eyes
second, so the visual system follows the spoken one: few controls, large
targets, one step after another.

**Key Characteristics:**
- Warm paper and dark ink by day; amber on near-black by night.
- Atkinson Hyperlegible Next everywhere, letters that are hard to confuse.
- Main buttons 3.5rem (56px) tall, reachable with a thumb.
- A stronger-contrast mode that turns muted text and borders into full ink.

## Colors

A warm, low-glare palette with one amber accent.

### Primary
- **Lamp Amber Ink** (#8a4b00): primary buttons, focus ring, links in the light theme.
- **Deep Amber** (#6d3b00): primary hover.
- **Lamp Glow** (#fbe8c8): subtle selected and highlight surfaces.

### Neutral
- **Warm Paper** (#fbf8f1): page background.
- **Card** (#ffffff): answers, panels.
- **Sunken Paper** (#f1ebdf): the photo frame's background.
- **Ink** (#1c1a16) and **Muted Ink** (#4d473d): text.
- **Rule** (#d9d1c1) and **Strong Rule** (#8a8070): borders.

### Dark theme
- **Night** (#12100c), **Night Card** (#1c1914), **Night Ink** (#f6efe2), **Night Muted** (#cfc4b0), **Night Amber** (#ffb547) as the accent.

### Named Rules
**The No-Glare Rule.** No pure white backgrounds in the page and no saturated colour fields; light stays warm and quiet.
**The Full-Ink Rule.** In stronger-contrast mode (system setting or Settings), muted text and every border take the full text colour.

## Typography

**Display Font:** Atkinson Hyperlegible Next (with ui-sans-serif, system-ui)
**Body Font:** Atkinson Hyperlegible Next

**Character:** one face built for low vision, used at generous sizes; hierarchy comes from size and weight, never from a second face.

### Hierarchy
- **Display** (700, clamp(2rem, 6vw, 2.75rem)): the "Lumos" title.
- **Headline** (700, 1.375rem): section headings (Photo, Answers, Ask about the photo).
- **Title** (600, 1.125rem): questions above answers, subheadings.
- **Body** (400, 1.0625rem, 1.6): answers and notes; sized to hold at 200% zoom.

## Layout

Phone first: one column; choose a photo, then Describe or Read text, then ask. From 64rem the page widens to 76rem and splits 5fr / 6fr: the photo side on the left stays in view (sticky) while the answers grow on the right; the photo's height is capped so Describe and Read text stay on a laptop's first screen. Before a photo is chosen, the right column shows a dashed placeholder telling what to do. The header keeps brand and preferences on one row at every width.

## Elevation & Depth

Flat. Depth comes from tonal layering (paper, card, sunken paper) and 1px borders; no shadows.

## Shapes

Soft and friendly: 0.75rem on controls, 1.125rem on cards and the photo frame, full pills for confidence badges.

## Components

### Buttons
- **Shape:** soft (0.75rem).
- **Primary:** Lamp Amber Ink background, white text, 3.5rem tall.
- **Example photos:** secondary buttons, 3.5rem tall, pressed state shown with `aria-pressed` and the primary fill.
- **Focus:** 2px ring in the accent with offset.

### Answer card
Card surface, 1.125rem radius, 1rem padding: the question as a title, the answer streamed by sentence, then the confidence indicator (word plus symbol, never colour alone).

### Navigation
No menu: brand with the eye mark on the left, theme (icon only on a phone) and the language link on the right.

## Do's and Don'ts

### Do:
- **Do** keep main actions at 3.5rem tall and in reading order.
- **Do** state confidence in words and a symbol on every answer.
- **Do** keep both themes and the stronger-contrast mode passing axe.

### Don't:
- **Don't** add a second typeface.
- **Don't** convey any state through colour alone.
- **Don't** add shadows or decorative imagery; the photo is the only picture.
