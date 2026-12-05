import { MODEL_CONFIDENCE, UNSURE_CONFIDENCE, answerOnDevice, type Engines } from "./device";
import { NO_TEXT, type OcrAnswer } from "./ocr";
import { MEDICINE_NOTE, MEDICINE_NOTE_EN } from "./safety";
import type { LookEvent } from "./types";
import type { Turn } from "./vlm-protocol";

const photo = new Blob(["x"], { type: "image/jpeg" });

function engines(ocr: OcrAnswer, reply: string[] = []) {
  const asked: { turns: readonly Turn[] }[] = [];
  const e: Engines = {
    readText: async () => ocr,
    async *ask(_photo, _system, turns) {
      asked.push({ turns });
      for (const r of reply) yield r;
    },
  };
  return { e, asked };
}

async function collect(gen: AsyncGenerator<LookEvent>) {
  const events: LookEvent[] = [];
  for await (const ev of gen) events.push(ev);
  return events;
}
const textOf = (events: LookEvent[]) => events.flatMap((e) => (e.type === "text" ? [e.delta] : [])).join("");
const signal = () => new AbortController().signal;

describe("answers made on the phone", () => {
  it("read text with Tesseract alone, with its confidence and the medicine note", async () => {
    const { e, asked } = engines({ text: "Dipirona Sódica 500 mg. 10 comprimidos.", level: "high", reason: "O texto está nítido" });
    const events = await collect(answerOnDevice({ task: "read", photo, history: [] }, signal(), e));
    expect(textOf(events)).toBe(`Dipirona Sódica 500 mg. 10 comprimidos. ${MEDICINE_NOTE}`);
    expect(events.at(-2)).toEqual({ type: "confidence", level: "high", reason: "O texto está nítido" });
    expect(events.at(-1)).toEqual({ type: "done" });
    expect(asked).toHaveLength(0);
  });

  it("say so when there is no text, with low confidence", async () => {
    const { e } = engines({ text: "", level: "low", reason: "Nenhum texto legível" });
    const events = await collect(answerOnDevice({ task: "read", photo, history: [] }, signal(), e));
    expect(textOf(events)).toBe(NO_TEXT);
    expect(events).toContainEqual(expect.objectContaining({ type: "confidence", level: "low" }));
  });

  it("describe with the model, hinting the text Tesseract was sure of, never more than medium confidence", async () => {
    const { e, asked } = engines({ text: "Conta de luz. Total 187,43.", level: "high", reason: "" }, ["Uma conta ", "de luz."]);
    const events = await collect(answerOnDevice({ task: "describe", photo, history: [] }, signal(), e));
    expect(textOf(events)).toBe("Uma conta de luz.");
    expect(asked[0]!.turns.at(-1)!.question).toContain('"Conta de luz. Total 187,43."');
    expect(events).toContainEqual({ type: "confidence", ...MODEL_CONFIDENCE });
  });

  it("leave out a text hint Tesseract was unsure of", async () => {
    const { e, asked } = engines({ text: "R$ 1B,9", level: "low", reason: "" }, ["Uma etiqueta."]);
    await collect(answerOnDevice({ task: "describe", photo, history: [] }, signal(), e));
    expect(asked[0]!.turns.at(-1)!.question).toBe("Descreva esta foto.");
  });

  it("send earlier turns with a follow-up, and mark answers that admit they cannot see as low", async () => {
    const { e, asked } = engines({ text: "", level: "low", reason: "" }, ["Não consigo ler o preço."]);
    const history = [{ question: "Descreva esta foto.", answer: "Uma etiqueta de preço." }];
    const events = await collect(answerOnDevice({ task: "ask", question: "Qual o preço?", photo, history }, signal(), e));
    expect(asked[0]!.turns).toEqual([...history, { question: "Qual o preço?", answer: "" }]);
    expect(events).toContainEqual({ type: "confidence", ...UNSURE_CONFIDENCE });
  });

  it("give no confidence to an answer that was stopped", async () => {
    const controller = new AbortController();
    const { e } = engines({ text: "", level: "low", reason: "" }, ["Uma ", "rua ", "com ", "carros."]);
    const events: LookEvent[] = [];
    for await (const ev of answerOnDevice({ task: "describe", photo, history: [] }, controller.signal, e)) {
      events.push(ev);
      if (events.length === 2) controller.abort();
    }
    expect(events.some((ev) => ev.type === "confidence" || ev.type === "done")).toBe(false);
  });

  it("report a model that fails, in words", async () => {
    const e: Engines = {
      readText: async () => ({ text: "", level: "low", reason: "" }),
      async *ask() {
        throw new Error("out of memory");
      },
    };
    const events = await collect(answerOnDevice({ task: "describe", photo, history: [] }, signal(), e));
    expect(events).toEqual([{ type: "error", message: "O modelo parou no meio da resposta. Tente de novo." }]);
  });
});

describe("answers made on the phone, in English", () => {
  it("ask the model in English and add the English notes", async () => {
    const systems: string[] = [];
    const questions: string[] = [];
    const e: Engines = {
      readText: async () => ({ text: "", level: "low", reason: "" }),
      async *ask(_photo, system, turns) {
        systems.push(system);
        questions.push(turns.at(-1)!.question);
        yield "A box of pills, 500 mg.";
      },
    };
    const events = await collect(answerOnDevice({ task: "describe", photo, history: [] }, signal(), e, "en"));
    expect(systems[0]).toContain("Answer in English");
    expect(questions[0]).toBe("Describe this photo.");
    expect(textOf(events)).toBe(`A box of pills, 500 mg. ${MEDICINE_NOTE_EN}`);
    expect(events).toContainEqual({ type: "confidence", ...MODEL_CONFIDENCE });
  });

  it("read text in English when there is none, and mark an English 'can't see' as low", async () => {
    const none = engines({ text: "", level: "low", reason: "Nenhum texto legível" });
    expect(textOf(await collect(answerOnDevice({ task: "read", photo, history: [] }, signal(), none.e, "en")))).toMatch(/^I found no text/);
    const unsure = engines({ text: "", level: "low", reason: "" }, ["I can't read the price."]);
    const events = await collect(answerOnDevice({ task: "ask", question: "What's the price?", photo, history: [] }, signal(), unsure.e, "en"));
    expect(events).toContainEqual({ type: "confidence", ...UNSURE_CONFIDENCE });
  });
});
