import { z } from "zod";

export const TASKS = ["describe", "read", "ask"] as const;
export type Task = (typeof TASKS)[number];
export type Mode = "demo" | "live";
export type Level = "high" | "medium" | "low";

export const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
/** About 3 MB once decoded, under the 4.5 MB request limit of serverless hosts. The page sends far less. */
export const MAX_IMAGE_BASE64 = 4_000_000;

export const LookRequest = z.object({
  mode: z.enum(["demo", "live"]).default("demo"),
  task: z.enum(TASKS),
  /** Demo: which example photo. */
  scene: z.string().max(40).optional(),
  /** Live: the photo itself. Never stored. */
  image: z
    .object({ mediaType: z.enum(MEDIA_TYPES), data: z.string().max(MAX_IMAGE_BASE64) })
    .optional(),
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
