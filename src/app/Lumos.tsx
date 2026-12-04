"use client";

import {
  Alert,
  Badge,
  Button,
  Checkbox,
  ConfidenceIndicator,
  Field,
  Select,
  StreamingResponse,
  TextInput,
  takeCompleteSentences,
  type AiState,
} from "@kaykesiquara/s-system";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { preparePhoto, readEvents, type PreparedPhoto } from "@/look/client";
import { PROMPT, answerOnDevice } from "@/look/device";
import { readText, type OcrAnswer } from "@/look/ocr";
import { SCENES, type Scene } from "@/look/scenes";
import { useSettings } from "@/look/settings";
import type { Level, LookEvent, Mode, Task } from "@/look/types";
import { askModel, loadModel, markDownloaded, wasDownloaded, type Device } from "@/look/vlm";
import { MODEL_SIZE_MB } from "@/look/vlm-protocol";
import { useSpeechInput } from "./useSpeechInput";
import styles from "./lumos.module.css";

type Photo = { readonly kind: "scene"; readonly scene: Scene } | { readonly kind: "own"; readonly photo: PreparedPhoto };

interface Turn {
  readonly id: number;
  readonly task: Task;
  /** What was asked, as the person would say it. */
  readonly label: string;
  /** Sent to the model as the question for this turn. */
  readonly prompt: string;
  readonly text: string;
  readonly state: AiState;
  readonly confidence?: { readonly level: Level; readonly reason: string };
  readonly problem?: string;
}

const LABEL: Record<Exclude<Task, "ask">, string> = { describe: "Descrever a foto", read: "Ler o texto" };

const STREAM_LABELS = {
  start: "Lumos está respondendo.",
  done: "Fim da resposta.",
  cancelled: "Resposta interrompida.",
  error: "A resposta falhou.",
  pause: "Pausar leitura",
  resume: "Retomar leitura",
};
const CONFIDENCE_LABELS = { high: "Certeza alta", medium: "Certeza média", low: "Certeza baixa: confira" };

type ModelState =
  | { readonly status: "idle" }
  | { readonly status: "loading"; readonly percent: number }
  | { readonly status: "ready"; readonly device: Device }
  | { readonly status: "failed"; readonly message: string };

// Tesseract runs once per photo; "Descrever" and questions reuse its text.
const ocrCache = new WeakMap<Blob, Promise<OcrAnswer>>();
function readOnce(photo: Blob): Promise<OcrAnswer> {
  let result = ocrCache.get(photo);
  if (!result) {
    result = readText(photo);
    result.catch(() => ocrCache.delete(photo));
    ocrCache.set(photo, result);
  }
  return result;
}
const ENGINES = { readText: readOnce, ask: askModel };

export function Lumos() {
  const [settings, update] = useSettings();
  const [model, setModelState] = useState<ModelState>({ status: "idle" });
  // The same state, readable from code that outlives a render: ask() runs from
  // startModel() after a load that began several renders ago.
  const modelNow = useRef<ModelState>({ status: "idle" });
  const setModel = (next: ModelState) => {
    modelNow.current = next;
    setModelState(next);
  };
  const [needsModel, setNeedsModel] = useState(false);
  const pending = useRef<{ task: Task; asked?: { label: string; prompt: string } } | null>(null);
  const modelHeadingRef = useRef<HTMLHeadingElement>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const controllerRef = useRef<AbortController | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const photoHeadingRef = useRef<HTMLHeadingElement>(null);
  const nextId = useRef(1);
  const focusPhoto = useRef(false);
  const speech = useSpeechInput((heard) => setQuestion(heard));

  const last = turns.at(-1);
  const busy = last?.state === "streaming";
  const device = settings.mode === "device";

  useSpokenAnswer(settings.speak, last);

  function patch(id: number, change: Partial<Turn> | ((t: Turn) => Partial<Turn>)) {
    setTurns((all) => all.map((t) => (t.id === id ? { ...t, ...(typeof change === "function" ? change(t) : change) } : t)));
  }

  function choose(next: Photo) {
    controllerRef.current?.abort();
    if (photo?.kind === "own") URL.revokeObjectURL(photo.photo.url);
    setPhoto(next);
    setTurns([]);
    setPhotoError("");
    focusPhoto.current = true;
  }

  // Tell a screen reader user the photo is in, and land them next to the actions.
  // After the render, so the heading exists even when the photo took a while to prepare.
  useEffect(() => {
    if (!focusPhoto.current) return;
    focusPhoto.current = false;
    photoHeadingRef.current?.focus();
  }, [photo]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setPreparing(true);
    setPhotoError("");
    try {
      choose({ kind: "own", photo: await preparePhoto(file) });
    } catch {
      setPhotoError("Não consegui abrir essa foto. Tente tirar outra.");
    } finally {
      setPreparing(false);
      if (cameraRef.current) cameraRef.current.value = "";
      if (galleryRef.current) galleryRef.current.value = "";
    }
  }

  function clearPhoto() {
    controllerRef.current?.abort();
    if (photo?.kind === "own") URL.revokeObjectURL(photo.photo.url);
    setPhoto(null);
    setTurns([]);
  }

  async function startModel() {
    setNeedsModel(false);
    setModel({ status: "loading", percent: 0 });
    let shown = 0;
    try {
      const where = await loadModel(({ loaded, total }) => {
        // Steps of 10%, so a screen reader is not told every byte. Progress
        // arrives thousands of times; only a new step reaches React.
        const percent = total ? Math.floor((loaded / total) * 10) * 10 : 0;
        if (percent === shown) return;
        shown = percent;
        setModel({ status: "loading", percent });
      });
      markDownloaded();
      setModel({ status: "ready", device: where });
      const next = pending.current;
      pending.current = null;
      if (next) void ask(next.task, next.asked);
    } catch (error) {
      setModel({ status: "failed", message: error instanceof Error ? error.message : String(error) });
    }
  }

  async function ask(task: Task, asked?: { label: string; prompt: string }) {
    if (!photo) return;
    // On the phone, describing and questions need the model; reading text does not.
    if (photo.kind === "own" && task !== "read" && modelNow.current.status !== "ready") {
      pending.current = { task, asked };
      if (modelNow.current.status === "loading") return;
      if (wasDownloaded()) void startModel();
      else {
        setNeedsModel(true);
        requestAnimationFrame(() => modelHeadingRef.current?.focus());
      }
      return;
    }
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    const id = nextId.current++;
    const label = task === "ask" ? asked!.label : LABEL[task];
    const prompt = task === "ask" ? asked!.prompt : PROMPT[task];
    // Earlier answers go back to the model so a follow-up can refer to them.
    const history = turns.filter((t) => t.state === "done" && t.text).map((t) => ({ question: t.prompt, answer: t.text }));
    setTurns((all) => [...all.map((t) => (t.state === "streaming" ? { ...t, state: "cancelled" as const } : t)), { id, task, label, prompt, text: "", state: "streaming" }]);

    try {
      let events: AsyncIterable<LookEvent>;
      if (photo.kind === "own") {
        events = answerOnDevice({ task, photo: photo.photo.blob, question: prompt, history }, controller.signal, ENGINES);
      } else {
        const response = await fetch("/api/look", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ task, scene: photo.scene.id, question: task === "ask" ? prompt : undefined, history }),
          signal: controller.signal,
        });
        if (!response.ok || !response.body) {
          const error = (await response.json().catch(() => null)) as { error?: string } | null;
          fail(id, error?.error ?? `O servidor respondeu com erro ${response.status}.`);
          return;
        }
        events = readEvents(response.body);
      }
      for await (const event of events) {
        if (event.type === "text") patch(id, (t) => ({ text: t.text + event.delta }));
        else if (event.type === "confidence") patch(id, { confidence: { level: event.level, reason: event.reason } });
        else if (event.type === "error") return fail(id, event.message);
        else if (event.type === "refused") {
          patch(id, { state: "refused", problem: event.message });
          return buzz([80, 60, 80]);
        } else if (event.type === "done") {
          patch(id, { state: "done" });
          buzz(40);
        }
      }
    } catch {
      if (controller.signal.aborted) return;
      fail(id, photo.kind === "own" ? "Algo deu errado ao ler a foto. Tente de novo." : "A conexão caiu. Tente de novo.");
    }
  }

  function fail(id: number, message: string) {
    patch(id, { state: "error", problem: message });
    buzz([80, 60, 80]);
  }

  function stop() {
    controllerRef.current?.abort();
    if (last?.state === "streaming") patch(last.id, { state: "cancelled" });
  }

  function buzz(pattern: number | number[]) {
    if (settings.vibrate) navigator.vibrate?.(pattern);
  }

  function submitQuestion(event: FormEvent) {
    event.preventDefault();
    const text = question.trim();
    if (!text) return;
    setQuestion("");
    void ask("ask", { label: text, prompt: text });
  }

  const photoName = photo?.kind === "scene" ? photo.scene.title : "Sua foto";
  const suggestions = photo?.kind === "scene" ? photo.scene.questions : [];

  return (
    <div className={styles.app}>
      <section aria-labelledby="choose-heading" className={styles.block}>
        <h2 id="choose-heading" className={styles.heading}>
          Foto
        </h2>
        {device ? (
          <div className={styles.stack}>
            <Button size="lg" variant="primary" onClick={() => cameraRef.current?.click()} loading={preparing}>
              Tirar foto
            </Button>
            <Button size="lg" variant="secondary" onClick={() => galleryRef.current?.click()} loading={preparing}>
              Escolher da galeria
            </Button>
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
            <input ref={galleryRef} type="file" accept="image/*" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
          </div>
        ) : (
          <p className={styles.note}>
            Esta é a demonstração: escolha uma foto de exemplo. As respostas foram gravadas. Para usar a sua câmera, escolha Minha câmera em
            Ajustes.
          </p>
        )}
        {photoError && (
          <Alert tone="danger" live>
            {photoError}
          </Alert>
        )}
        <h3 className={styles.subheading}>Fotos de exemplo</h3>
        <ul className={styles.scenes}>
          {SCENES.map((scene) => (
            <li key={scene.id}>
              <Button
                variant={photo?.kind === "scene" && photo.scene.id === scene.id ? "primary" : "secondary"}
                aria-pressed={photo?.kind === "scene" && photo.scene.id === scene.id}
                className={styles.sceneButton}
                onClick={() => choose({ kind: "scene", scene })}
              >
                {scene.title}
              </Button>
            </li>
          ))}
        </ul>
      </section>

      {photo && (
        <section aria-labelledby="photo-heading" className={styles.block}>
          <h2 id="photo-heading" ref={photoHeadingRef} tabIndex={-1} className={styles.heading}>
            Foto escolhida: {photoName}
          </h2>
          <div className={styles.preview}>
            {/* The photo is the question, not the answer: its text alternative is just what it is. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- an object URL or a fixed example, not worth the image optimiser */}
            <img src={photo.kind === "scene" ? photo.scene.image : photo.photo.url} alt={photoName} />
          </div>
          <div className={styles.actions}>
            <Button size="lg" variant="primary" onClick={() => void ask("describe")}>
              Descrever
            </Button>
            <Button size="lg" variant="primary" onClick={() => void ask("read")}>
              Ler texto
            </Button>
            {busy && (
              <Button size="lg" variant="secondary" onClick={stop}>
                Parar
              </Button>
            )}
          </div>
          <p className={styles.note}>
            {photo.kind === "own"
              ? "A foto fica só neste aparelho: o texto e a descrição são feitos aqui, sem enviar a foto a nenhum servidor."
              : "Foto de exemplo da demonstração."}{" "}
            <Button size="sm" variant="ghost" onClick={clearPhoto}>
              Apagar foto
            </Button>
          </p>
          {photo.kind === "own" && model.status === "ready" && model.device === "wasm" && (
            <p className={styles.note}>Este navegador não tem WebGPU, então o modelo roda mais devagar: cada resposta pode levar alguns minutos.</p>
          )}
          {photo.kind === "own" && (needsModel || model.status === "loading" || model.status === "failed") && (
            <ModelPanel model={model} headingRef={modelHeadingRef} onStart={() => void startModel()} />
          )}
        </section>
      )}

      {turns.length > 0 && (
        <section aria-labelledby="answers-heading" className={styles.block}>
          <h2 id="answers-heading" className={styles.heading}>
            Respostas
          </h2>
          <ol className={styles.turns}>
            {turns.map((turn) => (
              <li key={turn.id} className={styles.turn}>
                <h3 className={styles.question}>{turn.label}</h3>
                {turn === last ? (
                  <StreamingResponse text={turn.text} state={turn.state} labels={STREAM_LABELS} footer={<Footer turn={turn} />} />
                ) : (
                  <>
                    <p className={styles.answer}>{turn.text || "Sem resposta."}</p>
                    <Footer turn={turn} />
                  </>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {photo && (
        <section aria-labelledby="ask-heading" className={styles.block}>
          <h2 id="ask-heading" className={styles.heading}>
            Perguntar sobre a foto
          </h2>
          {suggestions.length > 0 && (
            <ul className={styles.suggestions} aria-label="Perguntas sugeridas">
              {suggestions.map((s) => (
                <li key={s.id}>
                  <Button variant="secondary" onClick={() => void ask("ask", { label: s.text, prompt: s.text })}>
                    {s.text}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={submitQuestion} className={styles.askForm}>
            <Field label="Sua pergunta" description={speech.supported ? "Escreva ou use o botão Falar." : undefined}>
              <TextInput value={question} onChange={(e) => setQuestion(e.target.value)} autoComplete="off" enterKeyHint="send" />
            </Field>
            <div className={styles.actions}>
              <Button type="submit" size="lg" variant="primary">
                Perguntar
              </Button>
              {speech.supported && (
                <Button type="button" size="lg" variant="secondary" aria-pressed={speech.listening} onClick={speech.toggle}>
                  {speech.listening ? "Parar de ouvir" : "Falar"}
                </Button>
              )}
            </div>
            {speech.error && (
              <Alert tone="warning" live>
                {speech.error}
              </Alert>
            )}
          </form>
        </section>
      )}

      <details className={styles.settings}>
        <summary>Ajustes</summary>
        <div className={styles.stack}>
          <Field
            label="Modo"
            description="A demonstração usa fotos de exemplo e respostas gravadas. Com a sua câmera, tudo é feito neste aparelho e a foto não sai dele."
          >
            <Select value={settings.mode} onChange={(e) => update({ mode: e.target.value as Mode })} disabled={busy}>
              <option value="demo">Demonstração</option>
              <option value="device">Minha câmera</option>
            </Select>
          </Field>
          <Checkbox
            label="Ler as respostas em voz alta"
            description="Deixe desligado se você usa leitor de tela: ele já lê as respostas."
            checked={settings.speak}
            onChange={(e) => update({ speak: e.target.checked })}
          />
          <Checkbox label="Vibrar quando a resposta terminar" checked={settings.vibrate} onChange={(e) => update({ vibrate: e.target.checked })} />
          <Checkbox label="Texto maior" checked={settings.largeText} onChange={(e) => update({ largeText: e.target.checked })} />
          <Checkbox label="Contraste mais forte" checked={settings.highContrast} onChange={(e) => update({ highContrast: e.target.checked })} />
        </div>
      </details>
    </div>
  );
}

function ModelPanel({ model, headingRef, onStart }: { model: ModelState; headingRef: React.RefObject<HTMLHeadingElement | null>; onStart: () => void }) {
  return (
    <div className={styles.model}>
      <h3 ref={headingRef} tabIndex={-1} className={styles.subheading}>
        Modelo para descrever a foto
      </h3>
      {model.status === "loading" ? (
        <>
          <progress className={styles.progress} max={100} value={model.percent} aria-label="Download do modelo" />
          <p role="status" className={styles.note}>
            {model.percent < 100 ? `Baixando o modelo: ${model.percent}%.` : "Abrindo o modelo…"}
          </p>
        </>
      ) : (
        <>
          <p className={styles.note}>
            Para descrever a foto e responder perguntas, o Lumos usa um modelo de IA que roda neste aparelho. Ele tem cerca de {MODEL_SIZE_MB} MB e
            é baixado uma vez só. Use Wi-Fi se puder. Ler texto funciona sem ele.
          </p>
          {model.status === "failed" && (
            <Alert tone="danger" title="O modelo não abriu" live>
              {model.message}. Pode faltar memória neste aparelho. Tente de novo ou use Ler texto.
            </Alert>
          )}
          <Button size="lg" variant="primary" onClick={onStart}>
            {model.status === "failed" ? "Tentar de novo" : `Baixar o modelo (${MODEL_SIZE_MB} MB)`}
          </Button>
        </>
      )}
    </div>
  );
}

function Footer({ turn }: { turn: Turn }) {
  if (turn.problem) {
    return (
      <Alert tone={turn.state === "refused" ? "warning" : "danger"} title={turn.state === "refused" ? "Sem resposta" : "Algo deu errado"}>
        {turn.problem}
      </Alert>
    );
  }
  if (!turn.confidence) return turn.state === "done" && turn.task === "ask" ? <Badge tone="neutral">Demonstração</Badge> : null;
  return <ConfidenceIndicator level={turn.confidence.level} reason={turn.confidence.reason} labels={CONFIDENCE_LABELS} />;
}

/** Speaks each sentence as it completes, with the phone's own voice, when the person turned that on. */
function useSpokenAnswer(enabled: boolean, turn: Turn | undefined) {
  const spoken = useRef<{ id: number; next: number }>({ id: 0, next: 0 });

  useEffect(() => {
    if (!enabled || !turn || typeof speechSynthesis === "undefined") return;
    if (spoken.current.id !== turn.id) {
      speechSynthesis.cancel();
      spoken.current = { id: turn.id, next: 0 };
    }
    const { sentences, next } = takeCompleteSentences(turn.text, spoken.current.next);
    // At the end, the last sentence may have no full stop after it.
    const finished = turn.state === "done" ? turn.text.slice(next).trim() : "";
    for (const sentence of [...sentences, finished].filter(Boolean)) {
      const utterance = new SpeechSynthesisUtterance(sentence);
      utterance.lang = "pt-BR";
      speechSynthesis.speak(utterance);
    }
    spoken.current.next = turn.state === "done" ? turn.text.length : next;
    if (turn.state === "cancelled") speechSynthesis.cancel();
  }, [enabled, turn]);

  useEffect(() => () => {
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }, []);
}
