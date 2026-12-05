// The page's side of the vision model: one worker, made when the person
// first asks for it, loaded once, then asked one question at a time.

import type { FromWorker, ToWorker, Turn } from "./vlm-protocol";

export type Device = "webgpu" | "wasm";
export interface Progress {
  readonly loaded: number;
  readonly total: number;
}

let worker: Worker | null = null;
let ready: Promise<Device> | null = null;
let nextId = 1;
const progressListeners = new Set<(p: Progress) => void>();

function getWorker(): Worker {
  worker ??= new Worker(new URL("./vlm.worker.ts", import.meta.url), { type: "module" });
  return worker;
}

const send = (message: ToWorker) => getWorker().postMessage(message);

/** Downloads (the first time) and starts the model. Safe to call again: it loads once. */
export function loadModel(onProgress?: (p: Progress) => void): Promise<Device> {
  if (onProgress) progressListeners.add(onProgress);
  ready ??= new Promise<Device>((resolve, reject) => {
    const w = getWorker();
    const onMessage = (event: MessageEvent<FromWorker>) => {
      const m = event.data;
      if (m.type === "progress") progressListeners.forEach((listener) => listener(m));
      else if (m.type === "ready") {
        w.removeEventListener("message", onMessage);
        w.removeEventListener("error", onError);
        resolve(m.device);
      } else if (m.type === "error" && m.id === undefined) {
        w.removeEventListener("message", onMessage);
        reject(new Error(m.message));
      }
    };
    // The worker's own script failed to load: say so instead of waiting forever.
    const onError = () => {
      w.removeEventListener("message", onMessage);
      // A worker that never started cannot be reused; the next try makes a new one.
      worker = null;
      reject(new Error("O navegador não conseguiu iniciar o modelo. Recarregue a página e tente de novo."));
    };
    w.addEventListener("error", onError, { once: true });
    w.addEventListener("message", onMessage);
    send({ type: "load" });
  });
  ready.catch(() => {
    ready = null;
  });
  return ready.finally(() => {
    if (onProgress) progressListeners.delete(onProgress);
  });
}

/** Streams the model's answer about the photo as text deltas. Stops when the signal does. */
export async function* askModel(
  photo: Blob,
  system: string,
  turns: readonly Turn[],
  signal: AbortSignal,
  maxTokens = 320,
): AsyncGenerator<string> {
  await loadModel();
  const w = getWorker();
  const id = nextId++;
  const queue: string[] = [];
  let finished = false;
  let failure: Error | null = null;
  let wake: (() => void) | null = null;

  const onMessage = (event: MessageEvent<FromWorker>) => {
    const m = event.data;
    if (!("id" in m) || m.id !== id) return;
    if (m.type === "token") queue.push(m.delta);
    else if (m.type === "end") finished = true;
    else if (m.type === "error") {
      failure = new Error(m.message);
      finished = true;
    }
    wake?.();
  };
  const onAbort = () => send({ type: "stop" });
  w.addEventListener("message", onMessage);
  signal.addEventListener("abort", onAbort);
  send({ type: "generate", id, photo, system, turns, maxTokens });

  try {
    for (;;) {
      while (queue.length) yield queue.shift()!;
      if (finished || signal.aborted) break;
      await new Promise<void>((resolve) => (wake = resolve));
      wake = null;
    }
    if (failure) throw failure;
  } finally {
    w.removeEventListener("message", onMessage);
    signal.removeEventListener("abort", onAbort);
    if (!finished) send({ type: "stop" });
  }
}

const READY_KEY = "lumos-model-downloaded";
/** Whether this browser downloaded the model before, so it can start without asking again. */
export const wasDownloaded = () => typeof localStorage !== "undefined" && localStorage.getItem(READY_KEY) === "1";
export const markDownloaded = () => localStorage.setItem(READY_KEY, "1");
