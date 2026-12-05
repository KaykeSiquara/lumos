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

<!-- impeccable:design-map -->
Name: Lumos
Colors: primary: lamp-amber-ink #8a4b00; neutral: warm-paper #fbf8f1; primary: lamp-glow #fbe8c8; primary: night-amber #ffb547; neutral: ink #1c1a16
Fonts: Atkinson Hyperlegible Next (display, headline, title, body)
Spacing: 2 0.5rem, 3 0.75rem, 4 1rem, 5 1.5rem, 6 2rem, 7 3rem
Radius: md 0.75rem, lg 1.125rem, full 999px
North Star: "The Reading Lamp" (A Luminária de Leitura)
Rules:
- The No-Glare Rule. No pure white backgrounds in the page and no saturated colour fields; light stays warm and quiet.
- The Full-Ink Rule. In stronger-contrast mode (system setting or Settings), muted text and every border take the full text colour.
Don't:
- Don't add a second typeface.
- Don't convey any state through colour alone.
- Don't add shadows or decorative imagery; the photo is the only picture.
Do:
- Do keep main actions at 3.5rem tall and in reading order.
- Do state confidence in words and a symbol on every answer.
- Do keep both themes and the stronger-contrast mode passing axe.
Map: src/app/globals.css
Full: .impeccable/design-full.md (read a section when you need its detail)
