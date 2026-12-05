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
import { PROMPTS, answerOnDevice } from "@/look/device";
import { readText, type OcrAnswer } from "@/look/ocr";
import { localScene, SCENES, type Scene } from "@/look/scenes";
import { HTML_LANG, pick, type Locale } from "@/i18n/locales";
import { messageText } from "@/i18n/messages-en";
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

type T = ReturnType<typeof pick>;

const taskLabel = (t: T): Record<Exclude<Task, "ask">, string> => ({ describe: t("Descrever a foto", "Describe the photo"), read: t("Ler o texto", "Read the text") });

const streamLabels = (t: T) => ({
  start: t("Lumos está respondendo.", "Lumos is answering."),
  done: t("Fim da resposta.", "End of the answer."),
  cancelled: t("Resposta interrompida.", "Answer stopped."),
  error: t("A resposta falhou.", "The answer failed."),
  pause: t("Pausar leitura", "Pause reading"),
  resume: t("Retomar leitura", "Resume reading"),
});
const confidenceLabels = (t: T) => ({ high: t("Certeza alta", "Sure"), medium: t("Certeza média", "Fairly sure"), low: t("Certeza baixa: confira", "Not sure: check") });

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

// The example photos as files, for questions the recordings don't cover:
// those go to the same model as a person's own photo.
const sceneFiles = new Map<string, Promise<Blob>>();
function sceneFile(scene: Scene): Promise<Blob> {
  let file = sceneFiles.get(scene.id);
  if (!file) {
    file = fetch(scene.image).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))));
    file.catch(() => sceneFiles.delete(scene.id));
    sceneFiles.set(scene.id, file);
  }
  return file;
}
const withoutConfidence = (text: string) => text.replace(/\n\s*(?:Certeza|Confidence)\s*:[\s\S]*$/i, "").trim();
const sameQuestion = (a: string, b: string) => {
  const norm = (x: string) => x.toLowerCase().replace(/[?!.¿¡\s]+$/u, "").replace(/\s+/g, " ").trim();
  return norm(a) === norm(b);
};

export function Lumos({ locale }: { locale: Locale }) {
  const t = pick(locale);
  const msg = messageText(locale);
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
  const [cleared, setCleared] = useState(false);
  const [dragging, setDragging] = useState(false);
  const chooseHeadingRef = useRef<HTMLHeadingElement>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const controllerRef = useRef<AbortController | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const photoHeadingRef = useRef<HTMLHeadingElement>(null);
  const nextId = useRef(1);
  const focusPhoto = useRef(false);
  const speech = useSpeechInput((heard) => setQuestion(heard), HTML_LANG[locale]);

  const last = turns.at(-1);
  const busy = last?.state === "streaming";
  const device = settings.mode === "device";

  useSpokenAnswer(settings.speak, last, locale);

  function patch(id: number, change: Partial<Turn> | ((t: Turn) => Partial<Turn>)) {
    setTurns((all) => all.map((t) => (t.id === id ? { ...t, ...(typeof change === "function" ? change(t) : change) } : t)));
  }

  function choose(next: Photo) {
    controllerRef.current?.abort();
    if (photo?.kind === "own") URL.revokeObjectURL(photo.photo.url);
    setPhoto(next);
    setTurns([]);
    setPhotoError("");
    setCleared(false);
    setNeedsModel(false);
    pending.current = null;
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
      setPhotoError(t("Não consegui abrir essa foto. Tente tirar outra.", "I couldn't open that photo. Try taking another."));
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
    setNeedsModel(false);
    pending.current = null;
    setCleared(true);
    // The photo's section is gone: land on the place to choose another.
    requestAnimationFrame(() => chooseHeadingRef.current?.focus());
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
    // On an example photo, only a question the recordings don't answer needs it.
    const scene = photo.kind === "scene" ? localScene(photo.scene, locale) : null;
    const match = scene && task === "ask" ? scene.questions.find((q) => sameQuestion(q.text, asked!.prompt)) : undefined;
    const recorded = !scene || task !== "ask" || match !== undefined;
    const onDevice = photo.kind === "own" ? task !== "read" : !recorded;
    if (onDevice && modelNow.current.status !== "ready") {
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
    const label = task === "ask" ? asked!.label : taskLabel(t)[task];
    const prompt = task === "ask" ? asked!.prompt : PROMPTS[locale][task];
    // Earlier answers go back to the model so a follow-up can refer to them.
    const history = turns.filter((t) => t.state === "done" && t.text).map((t) => ({ question: t.prompt, answer: t.text }));
    setTurns((all) => [...all.map((t) => (t.state === "streaming" ? { ...t, state: "cancelled" as const } : t)), { id, task, label, prompt, text: "", state: "streaming" }]);

    try {
      let events: AsyncIterable<LookEvent>;
      if (photo.kind === "own") {
        events = answerOnDevice({ task, photo: photo.photo.blob, question: prompt, history }, controller.signal, ENGINES, locale);
      } else if (onDevice && scene) {
        // The recorded reading is the text hint: no need to run Tesseract on an example.
        const engines = { readText: async () => ({ text: withoutConfidence(scene.read), level: "high" as const, reason: "" }), ask: askModel };
        events = answerOnDevice({ task, photo: await sceneFile(photo.scene), question: prompt, history }, controller.signal, engines, locale);
      } else {
        const response = await fetch("/api/look", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ task, lang: locale, scene: photo.scene.id, question: task === "ask" ? (match?.text ?? prompt) : undefined, history }),
          signal: controller.signal,
        });
        if (!response.ok || !response.body) {
          const error = (await response.json().catch(() => null)) as { error?: string } | null;
          fail(id, error?.error ? msg(error.error) : t(`O servidor respondeu com erro ${response.status}.`, `The server answered with error ${response.status}.`));
          return;
        }
        events = readEvents(response.body);
      }
      for await (const event of events) {
        if (event.type === "text") patch(id, (t) => ({ text: t.text + event.delta }));
        else if (event.type === "confidence") patch(id, { confidence: { level: event.level, reason: msg(event.reason) } });
        else if (event.type === "error") return fail(id, msg(event.message));
        else if (event.type === "refused") {
          patch(id, { state: "refused", problem: msg(event.message) });
          return buzz([80, 60, 80]);
        } else if (event.type === "done") {
          patch(id, { state: "done" });
          buzz(40);
        }
      }
    } catch {
      if (controller.signal.aborted) return;
      fail(id, onDevice ? t("Algo deu errado ao ler a foto. Tente de novo.", "Something went wrong reading the photo. Try again.") : t("A conexão caiu. Tente de novo.", "The connection dropped. Try again."));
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

  const shown = photo?.kind === "scene" ? localScene(photo.scene, locale) : null;
  const photoName = shown ? shown.title : t("Sua foto", "Your photo");
  const suggestions = shown ? shown.questions : [];

  return (
    <div className={styles.app}>
      {/* Phone: one column, in the order the hands use it. Desktop: the photo
          on the left, staying in view; answers and questions on the right. */}
      <div className={styles.photoSide}>
        <section aria-labelledby="choose-heading" className={styles.block}>
          <h2 id="choose-heading" ref={chooseHeadingRef} tabIndex={-1} className={styles.heading}>
            {t("Foto", "Photo")}
          </h2>
          {device ? (
            <div className={styles.stack}>
              <Button size="lg" variant="primary" onClick={() => cameraRef.current?.click()} loading={preparing}>
                {t("Tirar foto", "Take a photo")}
              </Button>
              <Button size="lg" variant="secondary" onClick={() => galleryRef.current?.click()} loading={preparing}>
                {t("Escolher da galeria", "Choose from the gallery")}
              </Button>
              <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
              <input ref={galleryRef} type="file" accept="image/*" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
            </div>
          ) : (
            <p className={styles.note}>
              {t(
                "Esta é a demonstração: escolha uma foto de exemplo e pergunte o que quiser. As perguntas sugeridas têm respostas gravadas; as outras são respondidas por um modelo de IA que roda neste aparelho. Para usar a sua câmera, escolha Minha câmera em Ajustes.",
                "This is the demo: choose an example photo and ask anything. The suggested questions have recorded answers; any other question is answered by an AI model that runs on this device. To use your own camera, choose My camera in Settings.",
              )}
            </p>
          )}
          {cleared && !photo && (
            <p role="status" className={styles.note}>
              {t("Foto apagada.", "Photo deleted.")}
            </p>
          )}
          {photoError && (
            <Alert tone="danger" live>
              {photoError}
            </Alert>
          )}
          <h3 className={styles.subheading}>{t("Fotos de exemplo", "Example photos")}</h3>
          <ul className={styles.scenes}>
            {SCENES.map((scene) => (
              <li key={scene.id}>
                <Button
                  variant={photo?.kind === "scene" && photo.scene.id === scene.id ? "primary" : "secondary"}
                  aria-pressed={photo?.kind === "scene" && photo.scene.id === scene.id}
                  className={styles.sceneButton}
                  onClick={() => choose({ kind: "scene", scene })}
                >
                  {localScene(scene, locale).title}
                </Button>
              </li>
            ))}
          </ul>
        </section>

      </div>

      <div className={styles.talkSide}>
        {!photo && (
          <div
            className={dragging ? `${styles.empty} ${styles.emptyDragging}` : styles.empty}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void onFile(e.dataTransfer.files[0]);
            }}
          >
            <p>
              {t(
                "Escolha uma foto de exemplo, ou arraste uma foto sua para cá, para ouvir o que há nela e fazer perguntas.",
                "Choose an example photo, or drag a photo of your own here, to hear what's in it and ask questions.",
              )}
            </p>
          </div>
        )}

        {photo && (
          <section aria-labelledby="photo-heading" className={styles.block}>
            <h2 id="photo-heading" ref={photoHeadingRef} tabIndex={-1} className={styles.heading}>
              {t("Foto escolhida", "Chosen photo")}: {photoName}
            </h2>
            <div className={styles.preview}>
              {/* The photo is the question, not the answer: its text alternative is just what it is. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- an object URL or a fixed example, not worth the image optimiser */}
              <img src={photo.kind === "scene" ? photo.scene.image : photo.photo.url} alt={photoName} />
            </div>
            <div className={styles.actions}>
              <Button size="lg" variant="primary" onClick={() => void ask("describe")}>
                {t("Descrever", "Describe")}
              </Button>
              <Button size="lg" variant="primary" onClick={() => void ask("read")}>
                {t("Ler texto", "Read text")}
              </Button>
              {busy && (
                <Button size="lg" variant="secondary" onClick={stop}>
                  {t("Parar", "Stop")}
                </Button>
              )}
              <Button size="lg" variant="secondary" onClick={clearPhoto}>
                {t("Apagar foto", "Delete photo")}
              </Button>
            </div>
            <p className={styles.note}>
              {photo.kind === "own"
                ? t(
                    "A foto fica só neste aparelho: o texto e a descrição são feitos aqui, sem enviar a foto a nenhum servidor.",
                    "The photo stays on this device: the text and the description are made here, without sending the photo to any server.",
                  )
                : t("Foto de exemplo da demonstração.", "An example photo from the demo.")}
            </p>
            {model.status === "ready" && model.device === "wasm" && (
              <p className={styles.note}>
                {t(
                  "Este navegador não tem WebGPU, então o modelo roda mais devagar: cada resposta pode levar alguns minutos.",
                  "This browser has no WebGPU, so the model runs slower: each answer can take a few minutes.",
                )}
              </p>
            )}
            {(needsModel || model.status === "loading" || model.status === "failed") && (
              <ModelPanel model={model} example={photo.kind === "scene"} headingRef={modelHeadingRef} onStart={() => void startModel()} t={t} />
            )}
          </section>
        )}

        {turns.length > 0 && (
          <section aria-labelledby="answers-heading" className={styles.block}>
            <h2 id="answers-heading" className={styles.heading}>
              {t("Respostas", "Answers")}
            </h2>
            <ol className={styles.turns}>
              {turns.map((turn) => (
                <li key={turn.id} className={styles.turn}>
                  <h3 className={styles.question}>{turn.label}</h3>
                  {turn === last ? (
                    <StreamingResponse text={turn.text} state={turn.state} labels={streamLabels(t)} footer={<Footer turn={turn} t={t} />} />
                  ) : (
                    <>
                      <p className={styles.answer}>{turn.text || t("Sem resposta.", "No answer.")}</p>
                      <Footer turn={turn} t={t} />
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
              {t("Perguntar sobre a foto", "Ask about the photo")}
            </h2>
            {suggestions.length > 0 && (
              <ul className={styles.suggestions} aria-label={t("Perguntas sugeridas", "Suggested questions")}>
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
              <Field label={t("Sua pergunta", "Your question")} description={speech.supported ? t("Escreva ou use o botão Falar.", "Type it or use the Speak button.") : undefined}>
                <TextInput value={question} onChange={(e) => setQuestion(e.target.value)} autoComplete="off" enterKeyHint="send" />
              </Field>
              <div className={styles.actions}>
                <Button type="submit" size="lg" variant="primary">
                  {t("Perguntar", "Ask")}
                </Button>
                {speech.supported && (
                  <Button type="button" size="lg" variant="secondary" aria-pressed={speech.listening} onClick={speech.toggle}>
                    {speech.listening ? t("Parar de ouvir", "Stop listening") : t("Falar", "Speak")}
                  </Button>
                )}
              </div>
              {speech.error && (
                <Alert tone="warning" live>
                  {msg(speech.error)}
                </Alert>
              )}
            </form>
          </section>
        )}

        <section aria-labelledby="settings-heading" className={styles.settings}>
          <h2 id="settings-heading" className={styles.heading}>
            {t("Ajustes", "Settings")}
          </h2>
          <div className={styles.stack}>
            <Field
              label={t("Modo", "Mode")}
              description={t(
                "A demonstração usa fotos de exemplo e respostas gravadas. Com a sua câmera, tudo é feito neste aparelho e a foto não sai dele.",
                "The demo uses example photos and recorded answers. With your camera, everything happens on this device and the photo never leaves it.",
              )}
            >
              <Select value={settings.mode} onChange={(e) => update({ mode: e.target.value as Mode })} disabled={busy}>
                <option value="demo">{t("Demonstração", "Demo")}</option>
                <option value="device">{t("Minha câmera", "My camera")}</option>
              </Select>
            </Field>
            <Checkbox
              label={t("Ler as respostas em voz alta", "Read the answers aloud")}
              description={t("Deixe desligado se você usa leitor de tela: ele já lê as respostas.", "Leave it off if you use a screen reader: it already reads the answers.")}
              checked={settings.speak}
              onChange={(e) => update({ speak: e.target.checked })}
            />
            <Checkbox label={t("Vibrar quando a resposta terminar", "Vibrate when the answer ends")} checked={settings.vibrate} onChange={(e) => update({ vibrate: e.target.checked })} />
            <Checkbox label={t("Texto maior", "Larger text")} checked={settings.largeText} onChange={(e) => update({ largeText: e.target.checked })} />
            <Checkbox label={t("Contraste mais forte", "Stronger contrast")} checked={settings.highContrast} onChange={(e) => update({ highContrast: e.target.checked })} />
          </div>
        </section>
      </div>
    </div>
  );
}

function ModelPanel({
  model,
  example,
  headingRef,
  onStart,
  t,
}: {
  model: ModelState;
  /** An example photo: only the questions without a recorded answer need the model. */
  example: boolean;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onStart: () => void;
  t: T;
}) {
  return (
    <div className={styles.model}>
      <h3 ref={headingRef} tabIndex={-1} className={styles.subheading}>
        {t("Modelo de IA neste aparelho", "AI model on this device")}
      </h3>
      {model.status === "loading" ? (
        <>
          <progress className={styles.progress} max={100} value={model.percent} aria-label={t("Download do modelo", "Model download")} />
          <p role="status" className={styles.note}>
            {model.percent < 100 ? t(`Baixando o modelo: ${model.percent}%.`, `Downloading the model: ${model.percent}%.`) : t("Abrindo o modelo…", "Opening the model…")}
          </p>
        </>
      ) : (
        <>
          <p className={styles.note}>
            {example
              ? t(
                  `Essa pergunta não tem resposta gravada. Para responder, o Lumos usa um modelo de IA que roda neste aparelho e olha a foto de verdade. Ele tem cerca de ${MODEL_SIZE_MB} MB e é baixado uma vez só. Use Wi-Fi se puder.`,
                  `That question has no recorded answer. To answer it, Lumos uses an AI model that runs on this device and really looks at the photo. It is about ${MODEL_SIZE_MB} MB and is downloaded once. Use Wi-Fi if you can.`,
                )
              : t(
                  `Para descrever a foto e responder perguntas, o Lumos usa um modelo de IA que roda neste aparelho. Ele tem cerca de ${MODEL_SIZE_MB} MB e é baixado uma vez só. Use Wi-Fi se puder. Ler texto funciona sem ele.`,
                  `To describe the photo and answer questions, Lumos uses an AI model that runs on this device. It is about ${MODEL_SIZE_MB} MB and is downloaded once. Use Wi-Fi if you can. Reading text works without it.`,
                )}
          </p>
          {model.status === "failed" && (
            <Alert tone="danger" title={t("O modelo não abriu", "The model didn't open")} live>
              {model.message}.{" "}
              {t("Pode faltar memória neste aparelho. Tente de novo ou use Ler texto.", "This device may be short of memory. Try again or use Read text.")}
            </Alert>
          )}
          <Button size="lg" variant="primary" onClick={onStart}>
            {model.status === "failed" ? t("Tentar de novo", "Try again") : t(`Baixar o modelo (${MODEL_SIZE_MB} MB)`, `Download the model (${MODEL_SIZE_MB} MB)`)}
          </Button>
        </>
      )}
    </div>
  );
}

function Footer({ turn, t }: { turn: Turn; t: T }) {
  if (turn.problem) {
    return (
      <Alert tone={turn.state === "refused" ? "warning" : "danger"} title={turn.state === "refused" ? t("Sem resposta", "No answer") : t("Algo deu errado", "Something went wrong")}>
        {turn.problem}
      </Alert>
    );
  }
  if (!turn.confidence) return turn.state === "done" && turn.task === "ask" ? <Badge tone="neutral">{t("Demonstração", "Demo")}</Badge> : null;
  return <ConfidenceIndicator level={turn.confidence.level} reason={turn.confidence.reason} labels={confidenceLabels(t)} />;
}

/** Speaks each sentence as it completes, with the phone's own voice, when the person turned that on. */
function useSpokenAnswer(enabled: boolean, turn: Turn | undefined, locale: Locale) {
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
      utterance.lang = HTML_LANG[locale];
      speechSynthesis.speak(utterance);
    }
    spoken.current.next = turn.state === "done" ? turn.text.length : next;
    if (turn.state === "cancelled") speechSynthesis.cancel();
  }, [enabled, turn, locale]);

  useEffect(() => () => {
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }, []);
}
