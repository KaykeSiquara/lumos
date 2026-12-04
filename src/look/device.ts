// Answers about the person's own photo, made on the phone. "Ler texto" is
// Tesseract alone. "Descrever" and questions go to a small vision model,
// with the text Tesseract found as a hint, since a 0.8B model reads small
// print worse than it sees a scene. Its confidence is decided here, not by
// the model: a model this size is never "sure".

import { NO_TEXT, type OcrAnswer } from "./ocr";
import { safetyNotes } from "./safety";
import type { LookEvent, Task } from "./types";
import type { Turn } from "./vlm-protocol";

export const SYSTEM = `Você é o Lumos e ajuda uma pessoa cega ou com baixa visão a entender uma foto tirada com o celular. Sua resposta será lida em voz alta.
Responda em português do Brasil, em poucas frases curtas, sem markdown, listas ou emojis. Comece pelo que mais importa.
Diga onde as coisas estão: à frente, à esquerda, à direita, perto ou longe.
Se não der para ver ou ler alguma coisa, diga isso. Nunca invente texto, números ou nomes.
Nunca diga quem é uma pessoa.`;

export const PROMPT = { describe: "Descreva esta foto.", read: "Leia o texto desta foto." } as const;

export const MODEL_CONFIDENCE = { level: "medium", reason: "Resposta de um modelo pequeno, feito para rodar no celular: confira o que for importante" } as const;
export const UNSURE_CONFIDENCE = { level: "low", reason: "O modelo disse que não conseguiu ver bem" } as const;

export interface Engines {
  readText(photo: Blob): Promise<OcrAnswer>;
  ask(photo: Blob, system: string, turns: readonly Turn[], signal: AbortSignal): AsyncIterable<string>;
}

export interface DeviceRequest {
  readonly task: Task;
  readonly photo: Blob;
  /** For "ask". */
  readonly question?: string;
  /** Earlier questions and answers about this photo, oldest first. */
  readonly history: readonly Turn[];
}

export async function* answerOnDevice(request: DeviceRequest, signal: AbortSignal, engines: Engines): AsyncGenerator<LookEvent> {
  const question = request.task === "ask" ? (request.question ?? "").trim() : PROMPT[request.task];
  if (!question) {
    yield { type: "error", message: "Escreva a pergunta." };
    return;
  }

  let ocr: OcrAnswer;
  try {
    ocr = await engines.readText(request.photo);
  } catch {
    yield { type: "error", message: "Não consegui ler a foto. Tente de novo." };
    return;
  }
  if (signal.aborted) return;

  if (request.task === "read") {
    const text = ocr.text || NO_TEXT;
    yield* sentences(text);
    yield* notes(question, text);
    yield { type: "confidence", level: ocr.level, reason: ocr.reason };
    yield { type: "done" };
    return;
  }

  // Only text Tesseract was fairly sure of: a wrong hint is worse than none.
  const hint = ocr.text && ocr.level !== "low" ? `\n\nTexto que um leitor automático encontrou na foto (pode ter erros): "${ocr.text}"` : "";
  const turns: Turn[] = [
    ...request.history.map((t, i) => (i === 0 ? { ...t, question: t.question + hint } : t)),
    { question: request.history.length === 0 ? question + hint : question, answer: "" },
  ];

  let answer = "";
  try {
    for await (const delta of engines.ask(request.photo, SYSTEM, turns, signal)) {
      if (signal.aborted) return;
      answer += delta;
      yield { type: "text", delta };
    }
  } catch {
    if (signal.aborted) return;
    yield { type: "error", message: "O modelo parou no meio da resposta. Tente de novo." };
    return;
  }
  // A stopped answer gets no confidence: it was not finished.
  if (signal.aborted) return;
  if (!answer.trim()) {
    yield { type: "error", message: "O modelo não respondeu. Tente de novo." };
    return;
  }
  yield* notes(question, answer);
  const unsure = /não (consigo|dá para|é possível|foi possível) (ver|ler|identificar|enxergar)|não está (legível|visível|nítid)/i.test(answer);
  yield { type: "confidence", ...(unsure ? UNSURE_CONFIDENCE : MODEL_CONFIDENCE) };
  yield { type: "done" };
}

function* sentences(text: string): Generator<LookEvent> {
  for (const piece of text.match(/[^.!?]+[.!?]*\s*/g) ?? [text]) yield { type: "text", delta: piece };
}

function* notes(question: string, answer: string): Generator<LookEvent> {
  let before = answer;
  for (const note of safetyNotes(question, answer)) {
    const delta = `${/\s$/.test(before) ? "" : " "}${note}`;
    before += delta;
    yield { type: "text", delta };
  }
}
