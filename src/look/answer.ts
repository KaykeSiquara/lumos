// Replays the demo's recorded answers word by word, through the same
// confidence handling and the same events as an answer made on the phone.

import { withConfidence } from "./confidence";
import { DEMO_FREE_QUESTION, findScene, localScene } from "./scenes";
import { DEMO_FREE_QUESTION_EN } from "./scenes-en";
import type { LookEvent, LookRequest } from "./types";

export interface AnswerOptions {
  /** Milliseconds between words. 0 in tests. */
  readonly demoDelay?: number;
}

export function answer(request: LookRequest, signal: AbortSignal, options: AnswerOptions = {}): AsyncGenerator<LookEvent> {
  return demo(request, signal, options.demoDelay ?? 35);
}

async function* demo(request: LookRequest, signal: AbortSignal, delay: number): AsyncGenerator<LookEvent> {
  const en = request.lang === "en";
  const found = findScene(request.scene);
  if (!found) {
    yield { type: "error", message: en ? "Choose one of the example photos." : "Escolha uma das fotos de exemplo." };
    return;
  }
  const scene = localScene(found, request.lang);
  let text: string;
  if (request.task === "ask") {
    const q = request.question ?? "";
    const known = scene.questions.find((x) => x.id === q || x.text.toLowerCase() === q.toLowerCase());
    if (!known) {
      // Not an answer about the photo, so it carries no confidence.
      yield* words(en ? DEMO_FREE_QUESTION_EN : DEMO_FREE_QUESTION, signal, delay);
      yield { type: "done" };
      return;
    }
    text = known.answer;
  } else {
    text = scene[request.task];
  }
  for await (const event of withConfidence(chunks(text, signal, delay))) {
    // A stopped answer gets no confidence: it was not finished.
    if (signal.aborted) return;
    yield event;
  }
  yield { type: "done" };
}

async function* words(text: string, signal: AbortSignal, delay: number): AsyncGenerator<LookEvent> {
  for await (const delta of chunks(text, signal, delay)) yield { type: "text", delta };
}

export async function* chunks(text: string, signal: AbortSignal, delay: number): AsyncGenerator<string> {
  for (const piece of text.match(/\S+\s*/g) ?? []) {
    if (signal.aborted) return;
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
    yield piece;
  }
}
