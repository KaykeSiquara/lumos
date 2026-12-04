// "Ler texto" on the phone: Tesseract, in a web worker, with the Portuguese
// model served from this site. Its word confidences decide how sure the
// answer says it is, and words it could not read are said to be unreadable
// instead of guessed.

import type { Level } from "./types";

export interface OcrWord {
  readonly text: string;
  /** 0 to 100, as Tesseract reports it. */
  readonly confidence: number;
}

export interface OcrAnswer {
  /** Empty when nothing could be read. */
  readonly text: string;
  readonly level: Level;
  readonly reason: string;
}

/** Below this, a word is called unreadable rather than read out. */
const UNREADABLE = 45;
export const UNREADABLE_WORD = "(ilegível)";
export const NO_TEXT = "Não encontrei texto que eu consiga ler nesta foto. Tente aproximar o celular, com mais luz e a câmera parada.";

/** Turns lines of words, in reading order, into the answer the person hears. */
export function summariseOcr(lines: readonly (readonly OcrWord[])[]): OcrAnswer {
  let kept = 0;
  let dropped = 0;
  let weighted = 0;
  let letters = 0;
  const sentences: string[] = [];

  for (const line of lines) {
    const out: string[] = [];
    for (const word of line) {
      const text = word.text.trim();
      // Tesseract reads specks and edges as one-character "words".
      if (!text || (text.length === 1 && !/[\p{L}\p{N}$%]/u.test(text))) continue;
      if (word.confidence < UNREADABLE) {
        dropped++;
        if (out.at(-1) !== UNREADABLE_WORD) out.push(UNREADABLE_WORD);
        continue;
      }
      kept++;
      weighted += word.confidence * text.length;
      letters += text.length;
      out.push(text);
    }
    if (out.length === 0 || out.every((w) => w === UNREADABLE_WORD)) continue;
    const sentence = out.join(" ");
    // One line, one sentence: a screen reader pauses between them.
    sentences.push(/[.!?:;]$/.test(sentence) ? sentence : `${sentence}.`);
  }

  if (kept === 0) return { text: "", level: "low", reason: "Nenhum texto legível" };

  const mean = weighted / letters;
  const share = dropped / (kept + dropped);
  let level: Level = mean >= 85 ? "high" : mean >= 65 ? "medium" : "low";
  if (share > 0 && level === "high") level = "medium";
  if (share > 0.3) level = "low";
  const reason =
    level === "high"
      ? "O texto está nítido"
      : share > 0
        ? "Parte do texto não deu para ler"
        : level === "medium"
          ? "Parte do texto saiu pouco nítida"
          : "O texto está difícil de ler; confira";
  return { text: sentences.join(" "), level, reason };
}

// The worker is made on first use and kept: the second photo reads in a moment.
type TesseractWorker = Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>>;
let worker: Promise<TesseractWorker> | null = null;

function getWorker(): Promise<TesseractWorker> {
  worker ??= import("tesseract.js").then(({ createWorker, OEM }) =>
    createWorker("por", OEM.LSTM_ONLY, {
      // Everything from this site: no photo or text goes anywhere else.
      workerPath: "/tesseract/worker.min.js",
      corePath: "/tesseract/",
      langPath: "/tesseract-lang",
    }),
  );
  worker.catch(() => {
    worker = null;
  });
  return worker;
}

/** Reads the text in a photo. Runs on the phone. */
export async function readText(photo: Blob): Promise<OcrAnswer> {
  const ocr = await getWorker();
  const { data } = await ocr.recognize(photo, {}, { blocks: true });
  const lines =
    data.blocks?.flatMap((b) => b.paragraphs.flatMap((p) => p.lines.map((l) => l.words.map((w) => ({ text: w.text, confidence: w.confidence }))))) ??
    [];
  return summariseOcr(lines);
}
