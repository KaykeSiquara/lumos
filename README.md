# Lumos

[Português](README.pt-BR.md)

A visual assistant for people who are blind or have low vision. Take a photo
and Lumos describes the scene, reads the text in it and answers follow-up
questions, by text or by voice. Every answer says how sure it is.

Everything runs on the phone, inside the browser: the photo never reaches a
server, and there is no account, API key or cost per question.
**[siquara-lumos.vercel.app](https://siquara-lumos.vercel.app)** opens on the demo,
with example photos and recorded answers; "Minha câmera" in Ajustes uses your
own photos.

## How it works on the device

- **Reading text** uses [Tesseract](https://github.com/naptha/tesseract.js) in
  WebAssembly, with the Portuguese model served by the site itself (about 5 MB
  the first time). Confidence comes from Tesseract's per-word confidence: a word
  it could not read well becomes "(ilegível)" instead of a guess, and that
  lowers the answer's confidence.
- **Describing and questions** use
  [Qwen3.5-0.8B](https://huggingface.co/onnx-community/Qwen3.5-0.8B-ONNX), a
  small vision model, with [Transformers.js](https://huggingface.co/docs/transformers.js)
  in a web worker: WebGPU where the browser has it, WebAssembly where it
  doesn't. The model is about 700 MB and is only downloaded when the person asks
  for it, after being told the size; it stays in the browser cache. Text that
  Tesseract read with confidence goes along with the question, because a model
  this size sees a scene better than it reads small print.
- **The description's confidence is set in code, not by the model.** A
  0.8-billion-parameter model is not "sure" of anything, so its answers come
  out as medium confidence, or low when it says itself that it could not see.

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

Every answer ends with a confidence indicator: a word, a number of filled marks
and a colour, so it survives greyscale and screen readers.

The instructions to the model say to never make up text, numbers or names and
to never say who a person is. Two rules are not left to the model, because a
small model can forget them: when the question or the answer is about a
medicine, Lumos adds that the dose is on the leaflet or with the pharmacist;
when it is about a street or a traffic light, it adds that one photo is not
enough to decide whether to cross. The demo answers follow the same rules: the
dark price tag gets "I can't read the price for sure, and I won't guess", with
low confidence.

## Privacy

The photo is shrunk on the phone (1568 px on the long side, JPEG) and read
there. It never leaves the browser: the server only delivers the page,
Tesseract's files and the demo's recorded answers, and the model comes from
Hugging Face with nothing of the person's attached. "Apagar foto" removes the
photo from the page. Settings stay on the device.

## Run it

```sh
npm install
npm run dev
```

Open http://localhost:3000. `npm run dev` and `npm run build` copy Tesseract's
files from `node_modules` to `public/tesseract`. No key or environment variable
is required.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e   # after the build; first time: npx playwright install chromium
```

The unit tests cover the confidence that comes from Tesseract (unreadable
words, a photo with no text), the medicine and crossing notes, the path of an
answer made on the device (with a fake model), the confidence line of the
recorded answers, stopping and the event stream reader. The Playwright tests
run on a production build, at 1440 px and on a phone: reading an example photo
and asking follow-ups, sentence announcements, stopping, settings that survive
a reload, a camera photo actually read by Tesseract in the browser, the size
warning before the model download, no sideways scroll with larger text, and no
axe violations in light and dark themes.

The demo route allows 20 questions a minute per address
(`LUMOS_REQUESTS_PER_MINUTE`), counted in memory per server instance.

## Stack

Next.js 16 (App Router, a route handler streaming NDJSON for the demo), React
19, TypeScript strict, Zod, Tesseract.js, Transformers.js with Qwen3.5-0.8B,
the Web Speech API and [S-System](https://github.com/KaykeSiquara/s-system). The example photos are
illustrations drawn for the demo; their sources are in `design/`.

## Not done yet

- Testing with TalkBack and VoiceOver on real phones, and with people who are
  blind or have low vision.
- Measuring response time and memory use of the model on ordinary phones. So
  far it has run in headless Chromium without WebGPU, on two desktop CPU
  threads: the first words of a description came after about a minute, the
  whole answer after nine.

## Licence

MIT
