import { answer } from "./answer";
import { SCENES, DEMO_FREE_QUESTION, localScene } from "./scenes";
import { SCENES_EN } from "./scenes-en";
import { LookRequest, type LookEvent } from "./types";

async function run(body: unknown, options = {}) {
  const events: LookEvent[] = [];
  for await (const e of answer(LookRequest.parse(body), new AbortController().signal, { demoDelay: 0, ...options })) events.push(e);
  return events;
}
const textOf = (events: LookEvent[]) => events.flatMap((e) => (e.type === "text" ? [e.delta] : [])).join("");

describe("demo answers", () => {
  it("replay the recorded text, then the confidence, then done", async () => {
    const events = await run({ task: "read", scene: "conta" });
    expect(textOf(events)).toBe(SCENES[1]!.read.split("\nCerteza")[0]);
    expect(events.at(-2)).toMatchObject({ type: "confidence", level: "medium" });
    expect(events.at(-1)).toEqual({ type: "done" });
  });

  it("answer suggested questions by id or by their text", async () => {
    const byId = await run({ task: "ask", scene: "preco", question: "preco" });
    const byText = await run({ task: "ask", scene: "preco", question: "qual o preço?" });
    expect(textOf(byId)).toBe(textOf(byText));
    expect(byId).toContainEqual(expect.objectContaining({ type: "confidence", level: "low" }));
  });

  it("say they are recorded when asked something else, with no confidence", async () => {
    const events = await run({ task: "ask", scene: "remedio", question: "De que cor é a mesa?" });
    expect(textOf(events)).toBe(DEMO_FREE_QUESTION);
    expect(events.some((e) => e.type === "confidence")).toBe(false);
  });

  it("every recorded answer ends with a confidence line", () => {
    for (const s of SCENES) {
      for (const text of [s.describe, s.read, ...s.questions.map((q) => q.answer)]) expect(text).toMatch(/\nCerteza: (alta|média|baixa) — .+$/);
    }
  });

  it("are recorded in English too, with the same confidence", async () => {
    for (const s of SCENES) {
      const en = localScene(s, "en");
      expect(SCENES_EN[s.id]).toBeDefined();
      expect(en.questions.map((q) => q.id)).toEqual(s.questions.map((q) => q.id));
      for (const text of [en.describe, en.read, ...en.questions.map((q) => q.answer)]) expect(text).toMatch(/\nConfidence: (high|medium|low) — .+$/);
    }
    const events = await run({ task: "ask", scene: "preco", question: "What's the price?", lang: "en" });
    expect(textOf(events)).toMatch(/^I can't read the price for certain/);
    expect(events).toContainEqual(expect.objectContaining({ type: "confidence", level: "low" }));
  });

  it("stop when the person stops", async () => {
    const controller = new AbortController();
    const events: LookEvent[] = [];
    for await (const e of answer(LookRequest.parse({ task: "describe", scene: "ponto" }), controller.signal, { demoDelay: 0 })) {
      events.push(e);
      if (events.length === 3) controller.abort();
    }
    expect(events).toHaveLength(3);
  });
});
