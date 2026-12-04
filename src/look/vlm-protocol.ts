// What the page and the vision model's worker say to each other.

export const MODEL_ID = "onnx-community/Qwen3.5-0.8B-ONNX";
/** What the person is told before the download: the 4-bit weights are 650 to 720 MB depending on the device. */
export const MODEL_SIZE_MB = 700;

export interface Turn {
  readonly question: string;
  /** Empty for the question being asked now. */
  readonly answer: string;
}

export type ToWorker =
  | { readonly type: "load" }
  | {
      readonly type: "generate";
      readonly id: number;
      readonly photo: Blob;
      readonly system: string;
      /** Oldest first; the photo goes with the first. */
      readonly turns: readonly Turn[];
      readonly maxTokens: number;
    }
  | { readonly type: "stop" };

export type FromWorker =
  | { readonly type: "progress"; readonly loaded: number; readonly total: number }
  | { readonly type: "ready"; readonly device: "webgpu" | "wasm" }
  | { readonly type: "token"; readonly id: number; readonly delta: string }
  | { readonly type: "end"; readonly id: number }
  | { readonly type: "error"; readonly id?: number; readonly message: string };
