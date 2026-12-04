// Turns a request into a stream of events. The demo replays the recorded
// answers word by word; live mode asks Claude about the photo. Both pass
// through the same confidence handling, so the page sees the same events.

import Anthropic from "@anthropic-ai/sdk";
import { withConfidence } from "./confidence";
import { DEMO_FREE_QUESTION, findScene } from "./scenes";
import type { LookEvent, LookRequest } from "./types";

export const LIVE_MODEL = "claude-sonnet-5-5";

const SYSTEM = `Você é o Lumos, um assistente para pessoas cegas ou com baixa visão. A pessoa tirou uma foto com o celular e quer saber o que há nela. Sua resposta será lida por um leitor de tela ou por voz.

Como responder:
- Comece pelo que mais importa para a pessoa. Frases curtas, em português do Brasil.
- Sem markdown, listas, títulos ou emojis.
- Ao descrever, diga o que está na foto e onde: à frente, à esquerda, à direita, perto ou longe, com distância aproximada em metros ou passos.
- Ao ler texto, siga a ordem de leitura e fique no que é útil. Valores e datas por extenso quando isso ajudar a ouvir: 187 reais e 43 centavos, 15 de dezembro de 2026.
- Nunca invente texto que você não consegue ler. Se uma parte está borrada, cortada, escura ou com reflexo, diga qual parte e como melhorar a foto: aproximar, mais luz, segurar firme, girar o objeto.
- Remédios: diga só o que está escrito na embalagem. Não sugira dose que não esteja escrita; indique a bula, o farmacêutico ou o médico.
- Ruas, travessias e obstáculos: diga que uma foto não basta para garantir segurança.
- Pessoas: descreva aparência e expressão, mas nunca diga quem a pessoa é.

A última linha é sempre "Certeza: alta", "Certeza: média" ou "Certeza: baixa", seguida de um travessão e o motivo em poucas palavras.`;

const PROMPT = { describe: "Descreva esta foto.", read: "Leia o texto desta foto." } as const;

export interface AnswerOptions {
  readonly apiKey?: string;
  /** Milliseconds between demo words. 0 in tests. */
  readonly demoDelay?: number;
  readonly today?: string;
}

export function answer(request: LookRequest, signal: AbortSignal, options: AnswerOptions = {}): AsyncGenerator<LookEvent> {
  return request.mode === "live" ? live(request, signal, options) : demo(request, signal, options.demoDelay ?? 35);
}

async function* demo(request: LookRequest, signal: AbortSignal, delay: number): AsyncGenerator<LookEvent> {
  const scene = findScene(request.scene);
  if (!scene) {
    yield { type: "error", message: "Escolha uma das fotos de exemplo." };
    return;
  }
  let text: string;
  if (request.task === "ask") {
    const q = request.question ?? "";
    const known = scene.questions.find((x) => x.id === q || x.text.toLowerCase() === q.toLowerCase());
    if (!known) {
      // Not an answer about the photo, so it carries no confidence.
      yield* words(DEMO_FREE_QUESTION, signal, delay);
      yield { type: "done" };
      return;
    }
    text = known.answer;
  } else {
    text = scene[request.task];
  }
  for await (const event of withConfidence(chunks(text, signal, delay))) {
    // A stopped answer gets no confidence: it was not finished.
    if (signal.aborted) return;
    yield event;
  }
  yield { type: "done" };
}

async function* words(text: string, signal: AbortSignal, delay: number): AsyncGenerator<LookEvent> {
  for await (const delta of chunks(text, signal, delay)) yield { type: "text", delta };
}

async function* chunks(text: string, signal: AbortSignal, delay: number): AsyncGenerator<string> {
  for (const piece of text.match(/\S+\s*/g) ?? []) {
    if (signal.aborted) return;
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
    yield piece;
  }
}

async function* live(request: LookRequest, signal: AbortSignal, options: AnswerOptions): AsyncGenerator<LookEvent> {
  if (!options.apiKey) {
    yield { type: "error", message: "O modo ao vivo precisa de uma chave da API da Anthropic." };
    return;
  }
  if (!request.image) {
    yield { type: "error", message: "Tire ou escolha uma foto primeiro." };
    return;
  }
  const client = new Anthropic({ apiKey: options.apiKey, maxRetries: 2 });
  const current = request.task === "ask" ? (request.question ?? "") : PROMPT[request.task];
  if (!current) {
    yield { type: "error", message: "Escreva a pergunta." };
    return;
  }

  const turns = [...request.history, { question: current, answer: "" }];
  const messages: Anthropic.MessageParam[] = turns.flatMap((turn, i): Anthropic.MessageParam[] => {
    const user: Anthropic.MessageParam = {
      role: "user",
      content:
        i === 0
          ? [
              {
                type: "image",
                source: { type: "base64", media_type: request.image!.mediaType, data: request.image!.data },
                // Follow-up questions about the same photo reuse it from the cache.
                cache_control: { type: "ephemeral" },
              },
              { type: "text", text: turn.question },
            ]
          : turn.question,
    };
    return turn.answer ? [user, { role: "assistant", content: turn.answer }] : [user];
  });

  const today = options.today ?? new Date().toISOString().slice(0, 10);
  const stream = client.messages.stream(
    {
      model: LIVE_MODEL,
      max_tokens: 2000,
      system: [
        { type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } },
        { type: "text", text: `Hoje é ${today}.` },
      ],
      messages,
      output_config: { effort: "low" },
    },
    { signal },
  );

  async function* deltas() {
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") yield event.delta.text;
    }
  }

  try {
    for await (const event of withConfidence(deltas())) yield event;
    const message = await stream.finalMessage();
    if (message.stop_reason === "refusal") {
      yield { type: "refused", message: "O modelo não quis responder sobre esta foto." };
      return;
    }
    yield { type: "done" };
  } catch (error) {
    if (signal.aborted) return;
    yield { type: "error", message: friendly(error) };
  }
}

function friendly(error: unknown): string {
  if (!(error instanceof Anthropic.APIError)) return "A resposta foi interrompida. Tente de novo.";
  switch (error.status) {
    case 401:
      return "A chave da API não foi aceita.";
    case 413:
      return "A foto é grande demais. Tente outra.";
    case 429:
    case 529:
      return "O serviço está ocupado. Tente de novo em alguns instantes.";
    default:
      return `A chamada ao modelo falhou${error.status ? ` (status ${error.status})` : ""}.`;
  }
}
