# Lumos

[Português](README.pt-BR.md)

A visual assistant for people who are blind or have low vision. Take a photo
and Lumos describes the scene, reads the text in it and answers follow-up
questions, by text or by voice. Every answer says how sure it is.

The demo uses example photos and recorded answers, so it works without an API
key and costs nothing: **[lumos-kaykesiquara.vercel.app](https://lumos-kaykesiquara.vercel.app)**

## Built for a screen reader first

The page was designed for TalkBack and VoiceOver, then for the eyes.

- **One column, few controls.** Pick a photo, then Describe or Read text, then
  ask. The main buttons are 56 px tall and reachable with a thumb.
- **Focus goes where the next step is.** After a photo is chosen, focus moves
  to "Foto escolhida: …", right before the actions, and the screen reader
  says the photo is in.
- **Answers are announced by sentence, not by word.** The answer streams in,
  but the live region gets whole sentences, at most one update at a time, with
  the start and end announced. This is the streaming component from
  [S-System](https://github.com/KaykeSiquara/s-system), which counts its
  announcements in its own tests.
- **Voice in and out are optional.** "Falar" uses the browser's speech
  recognition where there is one and is hidden where there isn't. Reading
  aloud with the phone's voice is off by default, since a screen reader
  already reads the answer; it is there for people with low vision who don't
  use one.
- **Vibration** when an answer ends, and a different pattern when it fails.
- **Larger text and stronger contrast** in Ajustes, kept on the device. The
  system's "increase contrast" setting is honoured too. Zoom is never blocked.

## Honest about what it can't see

The model ends every answer with a line such as "Certeza: baixa — foto escura".
The server takes that line off the text as it streams, so it is never read as
prose, and the page shows it as a confidence indicator: a word, a number of
filled marks and a colour, so it survives greyscale and screen readers.

The instructions to the model say to never make up text it cannot read, to say
which part is unreadable and how to take a better photo, to not suggest doses
that aren't on a medicine box, to say that one photo is not enough to decide
whether to cross a street, and to never identify people. The demo answers
follow the same rules: the dark price tag gets "I can't read the price for
sure, and I won't guess", with low confidence.

## Privacy

In live mode the photo is shrunk on the phone (1568 px on the long side, JPEG)
and sent with each question. The server does not write it anywhere: it lives
in that request and is gone when the answer ends. "Apagar foto" removes it
from the page. Settings stay on the device; the API key is not saved, not even
there.

## Run it

```sh
npm install
npm run dev
```

Open http://localhost:3000. Live mode calls Claude Sonnet 5.5 with the key
typed in Ajustes, sent in a request header. To let a deploy use its own key,
set `ANTHROPIC_API_KEY` and `LUMOS_SERVER_KEY=on` (see `.env.example`). Don't
do that on a public deploy: anyone could spend the key.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e   # after the build; first time: npx playwright install chromium
```

The unit tests cover the confidence line (hidden even when it arrives split
across chunks), the recorded answers, stopping, the event stream reader and
the rate limit. The Playwright tests run on a production build, at 1440 px and
on a phone: reading a photo and asking follow-ups, sentence announcements,
stopping, settings that survive a reload, a photo taken in live mode, no
sideways scroll with larger text, and no axe violations in light and dark
themes.

The API allows 20 questions a minute per address (`LUMOS_REQUESTS_PER_MINUTE`),
counted in memory per server instance.

## Stack

Next.js 16 (App Router, a route handler streaming NDJSON), React 19,
TypeScript strict, Zod, the Anthropic TypeScript SDK, the Web Speech API and
[S-System](https://github.com/KaykeSiquara/s-system). The example photos are
illustrations drawn for the demo; their sources are in `design/`.

## Not done yet

- Testing with TalkBack and VoiceOver on real phones, and with people who are
  blind or have low vision.
- A first run of live mode with a real key.

## Licence

MIT
