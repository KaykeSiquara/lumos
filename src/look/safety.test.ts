import { MEDICINE_NOTE, MEDICINE_NOTE_EN, STREET_NOTE, STREET_NOTE_EN, safetyNotes } from "./safety";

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

describe("safetyNotes in English", () => {
  it("adds the English notes, for English or Portuguese words", () => {
    expect(safetyNotes("How many should I take?", "Dipirona Sódica, 10 comprimidos.", "en")).toEqual([MEDICINE_NOTE_EN]);
    expect(safetyNotes("Can I cross?", "The pedestrian light is green.", "en")).toEqual([STREET_NOTE_EN]);
    expect(safetyNotes("Describe this photo.", "An electricity bill on a table.", "en")).toEqual([]);
  });
});
