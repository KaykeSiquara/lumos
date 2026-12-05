import { readConfidence, visibleText, withConfidence } from "./confidence";

async function* from(chunks: string[]) {
  for (const c of chunks) yield c;
}
async function collect<T>(it: AsyncIterable<T>) {
  const out: T[] = [];
  for await (const x of it) out.push(x);
  return out;
}

describe("confidence line", () => {
  it("is never shown, even half written", () => {
    expect(visibleText("Uma caixa.\nCerteza: alta — nítida")).toBe("Uma caixa.");
    expect(visibleText("Uma caixa.\nCer")).toBe("Uma caixa.");
    expect(visibleText("Uma caixa.\n")).toBe("Uma caixa.");
    expect(visibleText("Uma caixa. Certo")).toBe("Uma caixa. Certo");
  });

  it("reads the level and the reason", () => {
    expect(readConfidence("Texto.\nCerteza: baixa — foto escura.")).toEqual({ level: "low", reason: "Foto escura." });
    expect(readConfidence("Texto.\ncerteza: média")).toEqual({ level: "medium", reason: "" });
    expect(readConfidence("Texto.\nCerteza: Alta - nítido")).toEqual({ level: "high", reason: "Nítido" });
    expect(readConfidence("Texto sem a linha.")).toBeNull();
  });

  it("streams only the answer when the line arrives split across chunks", async () => {
    const events = await collect(withConfidence(from(["Vence em 15 ", "de dezembro.", "\nCer", "teza: baixa — dobra", " no papel."])));
    const text = events.flatMap((e) => (e.type === "text" ? [e.delta] : [])).join("");
    expect(text).toBe("Vence em 15 de dezembro.");
    expect(events.at(-1)).toEqual({ type: "confidence", level: "low", reason: "Dobra no papel." });
  });

  it("marks an answer without the line as medium, and says why", async () => {
    const events = await collect(withConfidence(from(["Uma mesa."])));
    expect(events).toEqual([
      { type: "text", delta: "Uma mesa." },
      { type: "confidence", level: "medium", reason: "O modelo não disse o quanto tem certeza." },
    ]);
  });
});

describe("English confidence line", () => {
  it("reads the level and the reason", () => {
    expect(readConfidence("It expires in August 2027.\nConfidence: high — the date is sharp.")).toEqual({ level: "high", reason: "The date is sharp." });
    expect(visibleText("It expires in August 2027.\nConfid")).toBe("It expires in August 2027.");
  });
});
