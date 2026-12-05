// The model ends every answer with one line: "Certeza: alta|média|baixa — why"
// ("Confidence: high|medium|low — why" in the English recordings).
// That line is taken off the text, so it is never shown or read aloud as
// prose, and turned into the confidence indicator instead.

import type { Level } from "./types";

const MARKERS = ["\nCerteza:", "\nConfidence:"];
const LINE = /(?:^|\n)\s*(?:Certeza|Confidence)\s*:\s*(alta|m[ée]dia|baixa|high|medium|low)\b\s*[-–—:,.]?\s*(.*)\s*$/i;

/** The part of a streamed answer that is safe to show: never the start of the confidence line. */
export function visibleText(full: string): string {
  const at = full.search(/(?:^|\n)\s*(?:Certeza|Confidence)\s*:/i);
  if (at >= 0) return full.slice(0, at).trimEnd();
  // Hold back a tail that could still turn into "\nCerteza:" or "\nConfidence:".
  for (const marker of MARKERS) {
    for (let k = Math.min(marker.length, full.length); k > 0; k--) {
      if (marker.toLowerCase().startsWith(full.slice(-k).toLowerCase())) return full.slice(0, -k);
    }
  }
  return full;
}

export function readConfidence(full: string): { level: Level; reason: string } | null {
  const m = LINE.exec(full.trimEnd());
  if (!m) return null;
  const word = m[1]!.toLowerCase();
  const level: Level = word === "alta" || word === "high" ? "high" : word === "baixa" || word === "low" ? "low" : "medium";
  const reason = (m[2] ?? "").trim();
  return { level, reason: reason.charAt(0).toUpperCase() + reason.slice(1) };
}

/**
 * Wraps a stream of text deltas: yields only the visible part, as it grows,
 * then the confidence. Without a confidence line the answer is marked medium:
 * the model was asked for one, and an answer that skips it is not a sure one.
 */
export async function* withConfidence(deltas: AsyncIterable<string>) {
  let full = "";
  let sent = "";
  for await (const delta of deltas) {
    full += delta;
    const visible = visibleText(full);
    if (visible.length > sent.length && visible.startsWith(sent)) {
      yield { type: "text" as const, delta: visible.slice(sent.length) };
      sent = visible;
    }
  }
  const rest = visibleText(full).trimEnd();
  if (rest.length > sent.length && rest.startsWith(sent)) yield { type: "text" as const, delta: rest.slice(sent.length) };
  const confidence = readConfidence(full) ?? { level: "medium" as const, reason: "O modelo não disse o quanto tem certeza." };
  yield { type: "confidence" as const, ...confidence };
}
