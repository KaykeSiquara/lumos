// Two things a small model on a phone cannot be trusted to remember every
// time: a photo of a medicine box is not a prescription, and a photo of a
// street is not enough to cross it. These notes are added in code, so they
// are there whatever the model wrote.

const MEDICINE = /\b(rem[ée]dios?|medicamentos?|medica[çc][ãa]o|comprimidos?|c[áa]psulas?|doses?|posologia|gotas|xarope|bula|\d+\s?mg)\b/i;
const STREET = /\b(atravess\w*|faixa de pedestres?|sem[áa]foros?|cruzamentos?|sinal (verde|vermelho|fechado|aberto)|carros? (vindo|passando))\b/i;

export const MEDICINE_NOTE = "Para saber quanto tomar, confira a bula ou pergunte ao farmacêutico ou ao médico.";
export const STREET_NOTE = "Uma foto não basta para saber se é seguro atravessar. Confirme com quem estiver por perto ou pelo som do trânsito.";

const MEDICINE_EN = /\b(medicines?|medications?|pills?|tablets?|capsules?|doses?|dosage|syrup|leaflet)\b/i;
const STREET_EN = /\b(cross(es|ing)?|crosswalk|zebra crossing|traffic lights?|pedestrian lights?|intersections?|(green|red) light|cars? (coming|passing))\b/i;

export const MEDICINE_NOTE_EN = "To know how much to take, check the leaflet or ask a pharmacist or a doctor.";
export const STREET_NOTE_EN = "A photo isn't enough to know whether it is safe to cross. Check with someone nearby or by the sound of the traffic.";

/** Sentences to add after an answer, given what was asked and what was answered. */
export function safetyNotes(question: string, answer: string, language: "pt" | "en" = "pt"): string[] {
  const both = `${question}\n${answer}`;
  const en = language === "en";
  const notes: string[] = [];
  // The label in the photo may be in Portuguese whatever the language of the answer.
  if ((MEDICINE.test(both) || MEDICINE_EN.test(both)) && !/\bbula\b|farmac[êe]utic|leaflet|pharmacist/i.test(answer)) notes.push(en ? MEDICINE_NOTE_EN : MEDICINE_NOTE);
  if ((STREET.test(both) || STREET_EN.test(both)) && !/foto não basta|photo isn'?t enough/i.test(answer)) notes.push(en ? STREET_NOTE_EN : STREET_NOTE);
  return notes;
}
