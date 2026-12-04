import { UNREADABLE_WORD, summariseOcr } from "./ocr";

const words = (text: string, confidence: number) => text.split(" ").map((t) => ({ text: t, confidence }));

describe("summariseOcr", () => {
  it("reads clear text with high confidence, one sentence per line", () => {
    const result = summariseOcr([words("Dipirona Sódica 500 mg", 93), words("10 comprimidos", 91)]);
    expect(result).toEqual({ text: "Dipirona Sódica 500 mg. 10 comprimidos.", level: "high", reason: "O texto está nítido" });
  });

  it("marks unreadable words instead of guessing them, and is less sure", () => {
    const result = summariseOcr([[...words("Total a pagar R$", 90), { text: "1B7,4E", confidence: 30 }]]);
    expect(result.text).toBe(`Total a pagar R$ ${UNREADABLE_WORD}.`);
    expect(result.level).toBe("medium");
    expect(result.reason).toBe("Parte do texto não deu para ler");
  });

  it("is unsure when much of the text is unreadable", () => {
    const result = summariseOcr([[...words("Preço", 80), ...words("a b c", 20)]]);
    expect(result.level).toBe("low");
  });

  it("finds no text in specks and blank lines", () => {
    expect(summariseOcr([[{ text: "|", confidence: 60 }], []])).toEqual({ text: "", level: "low", reason: "Nenhum texto legível" });
  });

  it("keeps the punctuation a line already has", () => {
    expect(summariseOcr([words("Validade: 08/2027", 90)]).text).toBe("Validade: 08/2027.");
    expect(summariseOcr([words("Atenção:", 90)]).text).toBe("Atenção:");
  });
});
