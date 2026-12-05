import { z } from "zod";

export const TASKS = ["describe", "read", "ask"] as const;
export type Task = (typeof TASKS)[number];
/** "device": the person's own photo, read and described on the phone itself. */
export type Mode = "demo" | "device";
export type Level = "high" | "medium" | "low";

/** A question about one of the demo's example photos. The person's own photos never reach the server. */
export const LookRequest = z.object({
  task: z.enum(TASKS),
  /** The page's language: the recorded answers exist in both. */
  lang: z.enum(["pt", "en"]).default("pt"),
  /** Which example photo. */
  scene: z.string().max(40).optional(),
  /** For "ask". In the demo, the id of a suggested question, or free text. */
  question: z.string().trim().max(500).optional(),
  /** Earlier questions and answers about this photo, oldest first. */
  history: z
    .array(z.object({ question: z.string().max(500), answer: z.string().max(4000) }))
    .max(10)
    .default([]),
});
export type LookRequest = z.infer<typeof LookRequest>;

export type LookEvent =
  | { readonly type: "text"; readonly delta: string }
  | { readonly type: "confidence"; readonly level: Level; readonly reason: string }
  | { readonly type: "refused"; readonly message: string }
  | { readonly type: "error"; readonly message: string }
  | { readonly type: "done" };
