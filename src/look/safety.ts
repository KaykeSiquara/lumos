// Two things a small model on a phone cannot be trusted to remember every
// time: a photo of a medicine box is not a prescription, and a photo of a
// street is not enough to cross it. These notes are added in code, so they
// are there whatever the model wrote.

const MEDICINE = /\b(rem[ée]dios?|medicamentos?|medica[çc][ãa]o|comprimidos?|c[áa]psulas?|doses?|posologia|gotas|xarope|bula|\d+\s?mg)\b/i;
const STREET = /\b(atravess\w*|faixa de pedestres?|sem[áa]foros?|cruzamentos?|sinal (verde|vermelho|fechado|aberto)|carros? (vindo|passando))\b/i;

export const MEDICINE_NOTE = "Para saber quanto tomar, confira a bula ou pergunte ao farmacêutico ou ao médico.";
export const STREET_NOTE = "Uma foto não basta para saber se é seguro atravessar. Confirme com quem estiver por perto ou pelo som do trânsito.";

/** Sentences to add after an answer, given what was asked and what was answered. */
export function safetyNotes(question: string, answer: string): string[] {
  const both = `${question}\n${answer}`;
  const notes: string[] = [];
  if (MEDICINE.test(both) && !/\bbula\b|farmac[êe]utic/i.test(answer)) notes.push(MEDICINE_NOTE);
  if (STREET.test(both) && !/foto não basta/i.test(answer)) notes.push(STREET_NOTE);
  return notes;
}
