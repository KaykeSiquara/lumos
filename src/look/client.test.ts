import { readEvents } from "./client";

function streamOf(parts: string[]) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const p of parts) controller.enqueue(encoder.encode(p));
      controller.close();
    },
  });
}

describe("readEvents", () => {
  it("rebuilds events split across chunks, accents included", async () => {
    const events = [];
    for await (const e of readEvents(streamOf(['{"type":"text","delta":"Médi', 'a"}\n{"type":', '"done"}']))) events.push(e);
    expect(events).toEqual([{ type: "text", delta: "Média" }, { type: "done" }]);
  });
});
