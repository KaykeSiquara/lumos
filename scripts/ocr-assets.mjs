// Copies Tesseract's worker and WebAssembly cores from node_modules to
// public/tesseract, so the page reads text with files from this site and
// the versions always match the installed package.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const out = new URL("../public/tesseract/", import.meta.url);
mkdirSync(out, { recursive: true });
const worker = join(dirname(require.resolve("tesseract.js")), "..", "dist", "worker.min.js");
const core = dirname(require.resolve("tesseract.js-core/package.json"));
copyFileSync(worker, new URL("worker.min.js", out));
for (const name of ["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"]) {
  copyFileSync(join(core, name), new URL(name, out));
}
