// Browser side: reading the event stream, and shrinking a photo before it
// leaves the phone. A 12-megapixel photo is 3 to 6 MB; the model reads text
// just as well at 1568 px on the long side, which is a few hundred KB.

import type { LookEvent } from "./types";

export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<LookEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      let newline: number;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (line) yield JSON.parse(line) as LookEvent;
      }
      if (done) break;
    }
    if (buffer.trim()) yield JSON.parse(buffer) as LookEvent;
  } finally {
    reader.releaseLock();
  }
}

export const LONG_SIDE = 1568;

export interface PreparedPhoto {
  readonly mediaType: "image/jpeg";
  /** Base64, without the data: prefix. */
  readonly data: string;
  /** An object URL for the preview. Revoke it when the photo is cleared. */
  readonly url: string;
}

export async function preparePhoto(file: Blob): Promise<PreparedPhoto> {
  // Honours the EXIF orientation, so a portrait photo is not sent sideways.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, LONG_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Não foi possível preparar a foto."))), "image/jpeg", 0.85),
  );
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  return { mediaType: "image/jpeg", data, url: URL.createObjectURL(blob) };
}
