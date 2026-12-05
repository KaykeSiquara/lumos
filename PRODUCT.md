# Product

<!-- impeccable:product-schema 1 -->

> Written from the repository (README, code, tests) without an interview.
> Lines marked *(inferred)* are reasonable readings of the code, not facts the
> owner confirmed.

## Platform

web

## Users

People who are blind or have low vision who want to know what is in a photo:
a medicine box, a bill, a bus stop sign, a price tag. They use a phone with
TalkBack or VoiceOver, often one-handed, sometimes in poor light.

## Product Purpose

Take a photo and Lumos describes the scene, reads the text in it and answers
follow-up questions, by text or by voice. Every answer says how sure it is and
what to do when it isn't (move closer, check with someone). Success: the person
gets the fact they needed and knows when not to trust it.

## Positioning

Everything runs on the phone, in the browser: Tesseract for text and a 0.8B
vision model for descriptions. The photo never reaches a server, and there is
no account, key or cost per question.

## Operating Context

- Phone first, screen reader first; desktop use is secondary *(inferred)*.
- The public site opens on a demo with example photos and recorded answers;
  "Minha câmera" in Settings uses the person's own photos.
- Answers are spoken sentence by sentence, can be stopped, and can trigger a
  vibration when done.

## Capabilities and Constraints

- Next.js 16, routes under `/pt` and `/en`; PWA manifest; Vercel.
- UI built with S-System (`StreamingResponse`, `ConfidenceIndicator`).
- Interface and demo answers in Brazilian Portuguese and English. Answers
  about the person's own photos come in Portuguese only (the on-device text
  model is Portuguese).
- Light and dark themes, larger text and stronger contrast settings.
- The model download (about 700 MB) happens only after the person is told the
  size and asks for it.

## Evidence on Hand

- Four example photos with recorded answers in `public/scenes/` and `src/look/`.
- No user research with blind or low-vision people has been done yet; it is
  planned. Do not claim it.

## Product Principles

1. Built for a screen reader first, then for the eyes.
2. Honest about uncertainty: confidence is set in code, never invented.
3. The photo stays on the device.
4. Few controls, large targets, focus moves to the next step.

## Accessibility & Inclusion

WCAG 2.2 AA in both themes and languages, axe in E2E; announcements by
sentence, not by token; 56 px main buttons; no meaning carried by colour alone.
Manual testing with TalkBack and VoiceOver on real phones is still pending.
