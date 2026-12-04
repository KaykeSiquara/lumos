// Runs the vision model in a web worker, so the page stays responsive while
// it thinks. WebGPU where the browser has it, WebAssembly otherwise. The
// weights come from Hugging Face once and stay in the browser's cache; the
// photo never leaves this worker.

import {
  AutoProcessor,
  env,
  InterruptableStoppingCriteria,
  Qwen3_5ForConditionalGeneration,
  RawImage,
  TextStreamer,
  type ProgressInfo,
} from "@huggingface/transformers";
import { MODEL_ID, type ToWorker, type FromWorker } from "./vlm-protocol";

type Loaded = { processor: Awaited<ReturnType<typeof AutoProcessor.from_pretrained>>; model: Qwen3_5ForConditionalGeneration };

let loading: Promise<Loaded> | null = null;
const stopping = new InterruptableStoppingCriteria();
const post = (message: FromWorker) => self.postMessage(message);

/** Longest side of the image the model sees. More pixels read small text better and cost time. */
const IMAGE_SIDE = 640;

/**
 * Transformers.js loads the WebAssembly build of onnxruntime made to sit
 * beside WebGPU ("asyncify"). That build has no CPU kernel for the 4-bit
 * GatherBlockQuantized the model's embeddings use, so without WebGPU the
 * model would not open. The plain build has it.
 */
function pickFullWasmBuild() {
  const wasm = env.backends.onnx.wasm;
  const version = env.backends.onnx.versions?.web;
  if (!wasm || !version) return;
  const base = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${version}/dist/ort-wasm-simd-threaded`;
  wasm.wasmPaths = { mjs: `${base}.mjs`, wasm: `${base}.wasm` };
}

async function load(): Promise<Loaded> {
  const gpu = "gpu" in navigator ? await (navigator as Navigator & { gpu: { requestAdapter(): Promise<{ features: Set<string> } | null> } }).gpu.requestAdapter().catch(() => null) : null;
  const device = gpu ? "webgpu" : "wasm";
  const dtype = gpu?.features.has("shader-f16") ? "q4f16" : "q4";
  if (!gpu) pickFullWasmBuild();
  let lastPercent = -1;
  const progress_callback = (info: ProgressInfo) => {
    if (info.status !== "progress_total") return;
    // One message per percent, not one per downloaded chunk.
    const percent = info.total ? Math.floor((info.loaded / info.total) * 100) : 0;
    if (percent === lastPercent) return;
    lastPercent = percent;
    post({ type: "progress", loaded: info.loaded, total: info.total });
  };
  const [processor, model] = await Promise.all([
    AutoProcessor.from_pretrained(MODEL_ID, { progress_callback }),
    Qwen3_5ForConditionalGeneration.from_pretrained(MODEL_ID, {
      dtype: { embed_tokens: dtype, vision_encoder: dtype, decoder_model_merged: dtype },
      device,
      progress_callback,
    }),
  ]);
  post({ type: "ready", device });
  return { processor, model: model as Qwen3_5ForConditionalGeneration };
}

self.addEventListener("message", async (event: MessageEvent<ToWorker>) => {
  const message = event.data;
  if (message.type === "stop") {
    stopping.interrupt();
    return;
  }
  try {
    loading ??= load();
    const { processor, model } = await loading;
    if (message.type === "load") return;

    const image = await RawImage.fromBlob(message.photo);
    const scale = Math.min(1, IMAGE_SIDE / Math.max(image.width, image.height));
    const small = scale < 1 ? await image.resize(Math.round(image.width * scale), Math.round(image.height * scale)) : image;

    const conversation = [
      { role: "system", content: message.system },
      ...message.turns.flatMap((turn, i) => [
        { role: "user", content: i === 0 ? [{ type: "image" }, { type: "text", text: turn.question }] : turn.question },
        ...(turn.answer ? [{ role: "assistant", content: turn.answer }] : []),
      ]),
    ];
    const text = processor.apply_chat_template(conversation as never, { add_generation_prompt: true, enable_thinking: false } as never) as string;
    const inputs = await processor(text, small);

    stopping.reset();
    const streamer = new TextStreamer(processor.tokenizer!, {
      skip_prompt: true,
      skip_special_tokens: true,
      callback_function: (delta: string) => post({ type: "token", id: message.id, delta }),
    });
    await model.generate({
      ...inputs,
      max_new_tokens: message.maxTokens,
      do_sample: false,
      repetition_penalty: 1.05,
      streamer,
      stopping_criteria: [stopping],
    } as never);
    post({ type: "end", id: message.id });
  } catch (error) {
    if (message.type === "load") loading = null;
    post({ type: "error", id: message.type === "generate" ? message.id : undefined, message: error instanceof Error ? error.message : String(error) });
  }
});
