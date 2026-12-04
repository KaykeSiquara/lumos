// Answers a question about a photo and streams the answer as NDJSON. The
// photo lives only in this request: it is not written anywhere, and it is
// gone when the response ends.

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

  const apiKey =
    request.headers.get("x-anthropic-key") || (process.env.LUMOS_SERVER_KEY === "on" ? process.env.ANTHROPIC_API_KEY : undefined);
  if (body.mode === "live" && !apiKey) return Response.json({ error: "O modo ao vivo precisa de uma chave da API da Anthropic." }, { status: 401 });

  const stop = new AbortController();
  const signal = AbortSignal.any([request.signal, stop.signal]);
  const events = answer(body, signal, { apiKey: apiKey ?? undefined });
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
