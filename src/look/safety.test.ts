import { MEDICINE_NOTE, STREET_NOTE, safetyNotes } from "./safety";

describe("safetyNotes", () => {
  it("adds the leaflet note when a medicine comes up, in the question or the answer", () => {
    expect(safetyNotes("Quantos devo tomar?", "Dipirona Sódica, 500 mg, 10 comprimidos.")).toEqual([MEDICINE_NOTE]);
    expect(safetyNotes("Qual a dose deste remédio?", "Não consigo ler.")).toEqual([MEDICINE_NOTE]);
  });

  it("does not repeat what the answer already says", () => {
    expect(safetyNotes("Qual a dose?", "Confira a bula.")).toEqual([]);
  });

  it("adds the crossing note for streets and traffic lights", () => {
    expect(safetyNotes("Posso atravessar?", "O semáforo de pedestres está verde.")).toEqual([STREET_NOTE]);
  });

  it("stays quiet about anything else", () => {
    expect(safetyNotes("Descreva esta foto.", "Uma conta de luz sobre a mesa, com valor de 187 reais.")).toEqual([]);
  });
});
