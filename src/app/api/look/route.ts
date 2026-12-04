// Streams a recorded answer about one of the demo's example photos as NDJSON.
// The person's own photos are read on the phone and never come here.

import { answer } from "@/look/answer";
import { LookRequest } from "@/look/types";
import { clientKey, rateLimiter } from "@/server/rate-limit";

const perMinute = Number(process.env.LUMOS_REQUESTS_PER_MINUTE) || 20;
const limit = rateLimiter({ limit: perMinute, windowMs: 60_000 });

export async function POST(request: Request) {
  const allowed = limit(clientKey(request));
  if (!allowed.ok) {
    return Response.json(
      { error: `Muitos pedidos seguidos. Tente de novo em ${allowed.retryAfter} segundos.` },
      { status: 429, headers: { "retry-after": String(allowed.retryAfter) } },
    );
  }

  const parsed = LookRequest.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Pedido inválido." }, { status: 400 });
  const body = parsed.data;

  const stop = new AbortController();
  const signal = AbortSignal.any([request.signal, stop.signal]);
  const events = answer(body, signal);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { value, done } = await events.next();
      if (done) controller.close();
      else controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`));
    },
    async cancel() {
      stop.abort();
      await events.return(undefined);
    },
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" },
  });
}
