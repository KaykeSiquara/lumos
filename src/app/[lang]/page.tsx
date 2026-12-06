import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { notFound } from "next/navigation";
import { hasLocale, pick } from "@/i18n/locales";
import { localScene, SCENES } from "@/look/scenes";
import { LandingMotion } from "@/ui/LandingMotion";
import { Prefs } from "@/ui/Prefs";
import kit from "@/ui/kit.module.css";
import styles from "./landing.module.css";

type Level = "high" | "medium" | "low";
const LEVEL: Record<string, Level> = { alta: "high", high: "high", média: "medium", medium: "medium", baixa: "low", low: "low" };

/** A recorded answer, split into what is said and how sure it is. */
function answer(text: string) {
  const [body = "", sure = ""] = text.split(/\n(?=(?:Certeza|Confidence)\s*:)/);
  const word = /:\s*(\S+)/.exec(sure)?.[1]?.toLowerCase() ?? "";
  return { body: body.trim(), level: LEVEL[word] ?? "medium" };
}

/** How sure: marks and a word, as the app shows it. */
function Sure({ level, label }: { level: Level; label: string }) {
  return (
    <span className={styles.sure} data-level={level}>
      <span className={styles.sureMarks} aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} data-filled={i < { high: 3, medium: 2, low: 1 }[level] ? "" : undefined} />
        ))}
      </span>
      {label}
    </span>
  );
}

const scene = (id: string, lang: "pt" | "en") => {
  const found = SCENES.find((s) => s.id === id);
  if (!found) throw new Error(`No scene ${id}`);
  return localScene(found, lang);
};

const svg = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);
const ICON = {
  camera: svg(
    <>
      <path d="M4 8h3l1.5-2h7L17 8h3v11H4Z" />
      <circle cx="12" cy="13" r="3.5" />
    </>,
  ),
  image: svg(
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4 18 5-5 4 4 3-3 4 4" />
    </>,
  ),
  mic: svg(
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </>,
  ),
  text: svg(<path d="M5 6h14M5 11h14M5 16h9" />),
  scene: svg(
    <>
      <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>,
  ),
  speaker: svg(
    <>
      <path d="M4 10v4h3l5 4V6L7 10Z" />
      <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
    </>,
  ),
};

const Mark = ({ className, eye = "var(--ss-on-accent)" }: { className?: string; eye?: string }) => (
  <svg className={className} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <circle cx="16" cy="16" r="15" fill="currentColor" />
    <path d="M5 16c3-5.5 6.7-8 11-8s8 2.5 11 8c-3 5.5-6.7 8-11 8s-8-2.5-11-8Z" fill="none" stroke={eye} strokeWidth="2.25" strokeLinejoin="round" />
    <circle cx="16" cy="16" r="3.75" fill={eye} />
  </svg>
);

/** A wire from each of `n` rows into the middle, or out from the middle. */
const wires = (n: number, out: boolean) =>
  Array.from({ length: n }, (_, i) => {
    const y = ((i + 0.5) / n) * 100;
    return out ? `M0 50 C 55 50, 45 ${y}, 100 ${y}` : `M0 ${y} C 55 ${y}, 45 50, 100 50`;
  });

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = pick(lang);
  const demo = `/${lang}/demo`;
  const github = "https://github.com/KaykeSiquara/lumos";
  const sureLabel: Record<Level, string> = {
    high: t("Certeza alta", "Sure"),
    medium: t("Certeza média", "Fairly sure"),
    low: t("Certeza baixa: confira", "Not sure: check"),
  };

  const bill = scene("conta", lang);
  const billRead = answer(bill.read);
  const stop = scene("ponto", lang);
  const stopSaid = answer(stop.describe);
  const stopRead = answer(stop.read);
  const barcode = bill.questions.find((q) => q.id === "codigo") ?? bill.questions[0];
  const barcodeSaid = answer(barcode?.answer ?? "");
  const firstSentences = (text: string, n: number) => (text.match(/[^.!?]+[.!?]+/g) ?? [text]).slice(0, n).join("").trim();

  const steps = [
    {
      title: t("Tire ou escolha uma foto", "Take or choose a photo"),
      text: t(
        "Use a câmera do celular ou uma foto que você já tem. Tudo funciona com o leitor de tela, do começo ao fim.",
        "Use the phone's camera or a photo you already have. Everything works with a screen reader, start to finish.",
      ),
      panel: (
        <ul className={styles.thumbs}>
          {SCENES.map((s) => (
            <li key={s.id}>
              <Image src={s.image} alt="" width={600} height={450} sizes="(min-width: 64rem) 16rem, 45vw" />
              <span>{localScene(s, lang).title}</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      title: t("Ouça o texto e a cena", "Hear the text and the scene"),
      text: t(
        "Ler texto lê rótulos, contas e placas na hora. Descrever conta o que aparece na foto, uma frase de cada vez.",
        "Read text reads labels, bills and signs straight away. Describe tells you what is in the photo, one sentence at a time.",
      ),
      panel: (
        <div className={styles.card}>
          <Image className={styles.cardPhoto} src={stop.image} alt="" width={1200} height={900} sizes="(min-width: 64rem) 32rem, 90vw" />
          <p className={styles.said}>{firstSentences(stopSaid.body, 3)}</p>
          <Sure level={stopSaid.level} label={sureLabel[stopSaid.level]} />
        </div>
      ),
    },
    {
      title: t("Pergunte, e saiba o quanto ele tem certeza", "Ask, and hear how sure it is"),
      text: t(
        "Toda resposta diz se a certeza é alta, média ou baixa. Quando não dá para ler, o Lumos avisa em vez de adivinhar.",
        "Every answer says whether it is sure, fairly sure or not sure. When it can't read something, Lumos says so instead of guessing.",
      ),
      panel: (
        <div className={`${styles.card} ${styles.chat}`}>
          <p className={styles.question}>{barcode?.text}</p>
          <p className={styles.said}>{firstSentences(barcodeSaid.body, 2)}</p>
          <Sure level={barcodeSaid.level} label={sureLabel[barcodeSaid.level]} />
        </div>
      ),
    },
  ];

  // The example photos and answers, floating around the headline.
  const thumb = (id: string) => {
    const s = SCENES.find((x) => x.id === id);
    return s ? (
      <>
        <Image className={styles.floatPhoto} src={s.image} alt="" width={600} height={450} sizes="14rem" />
        <strong>{localScene(s, lang).title}</strong>
      </>
    ) : null;
  };
  const floaters: { x: string; y: string; w?: string; depth: number; far?: boolean; wide?: boolean; bob: string; card: ReactNode }[] = [
    { x: "2%", y: "26%", w: "12.5rem", depth: 1.5, bob: "6s", card: thumb("remedio") },
    {
      x: "5%",
      y: "62%",
      w: "14rem",
      depth: 2.1,
      bob: "7s",
      card: (
        <>
          <span className={kit.fhead}>{t("Ler texto", "Read text")}</span>
          {firstSentences(stopRead.body, 2)}
        </>
      ),
    },
    { x: "-2%", y: "86%", w: "11rem", depth: 0.7, far: true, wide: true, bob: "6.5s", card: thumb("preco") },
    { x: "84%", y: "24%", w: "12.5rem", depth: 1.8, bob: "5.5s", card: thumb("ponto") },
    {
      x: "83%",
      y: "60%",
      w: "13rem",
      depth: 1.1,
      bob: "8s",
      card: (
        <>
          <span className={kit.fhead}>{t("Pergunta", "Question")}</span>
          {barcode?.text}
          <Sure level={barcodeSaid.level} label={sureLabel[barcodeSaid.level]} />
        </>
      ),
    },
    {
      x: "80%",
      y: "86%",
      w: "13rem",
      depth: 0.6,
      far: true,
      wide: true,
      bob: "7.5s",
      card: <span className={kit.ftag}>{t("A foto não sai do aparelho", "The photo stays on the device")}</span>,
    },
  ];

  const facts = [
    {
      value: 0,
      suffix: "",
      pt: "Fotos enviadas a um servidor",
      en: "Photos sent to a server",
      notePt: "Com a sua câmera, o texto é lido e a foto é descrita no navegador. Ao apagar a foto ou fechar a página, ela some.",
      noteEn: "With your camera, the text is read and the photo described in the browser. Delete the photo or close the page, and it is gone.",
    },
    {
      value: 3,
      suffix: "",
      pt: "Graus de certeza, em palavras",
      en: "Degrees of certainty, in words",
      notePt: "Alta, média ou baixa em toda resposta, nunca só em cor.",
      noteEn: "Sure, fairly sure or not sure on every answer, never only in colour.",
    },
    {
      value: 700,
      suffix: " MB",
      pt: "Modelo de descrição, baixado uma vez",
      en: "Description model, downloaded once",
      notePt: "Ler texto funciona na hora, sem baixar nada.",
      noteEn: "Read text works straight away, with nothing to download.",
    },
    {
      value: 4,
      suffix: "",
      pt: "Fotos de exemplo para testar",
      en: "Example photos to try",
      notePt: "Respondem na hora, sem câmera e sem download.",
      noteEn: "They answer straight away, with no camera and no download.",
    },
  ];

  const inputs = [
    { icon: ICON.camera, label: t("Câmera", "Camera") },
    { icon: ICON.image, label: t("Foto da galeria", "Photo you have") },
    { icon: ICON.mic, label: t("Pergunta por voz", "Spoken question") },
  ];
  const outputs = [
    { icon: ICON.text, label: t("Texto lido", "Text read out") },
    { icon: ICON.scene, label: t("Descrição da cena", "Scene described") },
    { icon: ICON.speaker, label: t("Resposta com certeza", "Answer, with how sure") },
  ];
  const chips = t(
    "Leitor de tela · TalkBack · VoiceOver · Alto contraste · Letra grande · Frase por frase · Vibração no fim · Certeza em palavras · Roda no navegador · Português e inglês",
    "Screen reader · TalkBack · VoiceOver · High contrast · Large type · Sentence by sentence · A buzz at the end · Certainty in words · Runs in the browser · English and Portuguese",
  ).split(" · ");

  return (
    <>
      <LandingMotion />
      <header className={styles.top}>
        <div className={styles.topWrap}>
          <span className={styles.brand}>
            <Mark className={styles.mark} />
            Lumos
          </span>
          <nav className={styles.nav} aria-label={t("Seções", "Sections")}>
            <a href="#como-funciona">{t("Como funciona", "How it works")}</a>
            <Link href={demo}>{t("Demonstração", "Demo")}</Link>
          </nav>
          <Prefs locale={lang} />
        </div>
      </header>

      <main className={`${kit.page} ${styles.page}`}>
        <section className={kit.hero} aria-labelledby="hero-heading" data-hero>
          <div className={kit.mesh} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className={kit.dots} aria-hidden="true" />
          <div className={kit.ripples} aria-hidden="true" data-ripples />

          <ul className={kit.floaters} aria-hidden="true">
            {floaters.map((f, i) => (
              <li
                key={i}
                className={`${kit.floater} ${f.far ? kit.far : ""}`}
                style={{ "--x": f.x, "--y": f.y, "--w": f.w, "--bob": f.bob } as CSSProperties}
                data-float
                data-depth={f.depth}
                data-wide={f.wide ? "" : undefined}
              >
                <div>
                  <div className={`${kit.fcard} ${styles.float}`}>{f.card}</div>
                </div>
              </li>
            ))}
          </ul>

          <div className={`${kit.wrap} ${kit.heroCopy}`}>
            <p className={kit.chip} data-enter>
              {t("A foto não sai do aparelho", "The photo never leaves the device")}
            </p>
            <h1 id="hero-heading" className={kit.title} data-split>
              {lang === "pt" ? (
                <>
                  Assistente visual para pessoas <span className={kit.accent}>cegas ou com baixa visão</span>
                </>
              ) : (
                <>
                  A visual assistant for <span className={kit.accent}>blind and low-vision</span> people
                </>
              )}
            </h1>
            <p className={kit.swapLine} data-enter>
              <span aria-hidden="true">{t("Lê em voz alta", "Reads out")}</span>
              <span className={kit.swap} aria-hidden="true" data-swap>
                <span>{t("rótulos", "labels")}</span>
                <span>{t("contas", "bills")}</span>
                <span>{t("placas", "signs")}</span>
                <span>{t("remédios", "medicine")}</span>
              </span>
              <span className={kit.srOnly}>{t("Lê em voz alta rótulos, contas, placas e remédios.", "Reads out labels, bills, signs and medicine.")}</span>
            </p>
            <p className={kit.lead} data-enter>
              {t(
                "Tire uma foto de um rótulo, de uma conta ou de uma placa. O Lumos lê o texto, descreve a cena e responde o que você perguntar, no ritmo do seu leitor de tela.",
                "Take a photo of a label, a bill or a sign. Lumos reads the text, describes the scene and answers your questions, at the pace of your screen reader.",
              )}
            </p>
            <div className={kit.ctaRow} data-enter>
              <Link href={demo} className={kit.cta}>
                {t("Testar a demo", "Try the demo")}
              </Link>
              <a href="#como-funciona" className={kit.ghost}>
                {t("Ver como funciona", "See how it works")}
              </a>
            </div>
          </div>

          <div className={kit.device} data-rise>
            <div className={kit.prompt} aria-hidden="true">
              <span className={kit.promptText} data-type data-type-class={kit.typed}>
                {t("Ler o texto desta conta de luz", "Read the text on this electricity bill")}
              </span>
              <span className={kit.promptGo}>↑</span>
            </div>
            <figure className={styles.frame} aria-hidden="true">
              <Image className={styles.framePhoto} src={bill.image} alt="" width={1200} height={900} sizes="(min-width: 64rem) 26rem, 90vw" priority />
              <figcaption className={styles.frameAnswer}>
                <span className={styles.frameTask}>{t("Ler texto", "Read text")}</span>
                <span className={styles.said}>{firstSentences(billRead.body, 4)}</span>
                <Sure level={billRead.level} label={sureLabel[billRead.level]} />
              </figcaption>
            </figure>
          </div>
        </section>

        <section className={kit.portal} aria-labelledby="problem-heading" data-portal>
          <div className={kit.rings} aria-hidden="true" data-rings>
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
          <div className={`${kit.wrap} ${kit.portalInner}`} data-portal-inner>
            <p className={kit.label}>
              <b>[01]</b> {t("Para quê", "What for")}
            </p>
            <h2 id="problem-heading" className={kit.statement} data-reveal>
              {t(
                "Ler a validade de um remédio, o valor de uma conta ou a linha do ônibus não deveria depender de mais ninguém.",
                "Reading a medicine's expiry date, the amount on a bill or the bus line shouldn't depend on anyone else.",
              )}
            </h2>
          </div>
        </section>

        <section id="como-funciona" className={kit.how} aria-labelledby="how-heading" data-steps>
          <div className={kit.wrap}>
            <div className={kit.head}>
              <p className={kit.label}>
                <b>[02]</b> {t("Passo a passo", "Step by step")}
              </p>
              <h2 id="how-heading" className={kit.sectionTitle}>
                {lang === "pt" ? (
                  <>
                    Como funciona, <span className={kit.accent}>em três passos</span>
                  </>
                ) : (
                  <>
                    How it works, <span className={kit.accent}>in three steps</span>
                  </>
                )}
              </h2>
            </div>
            <div className={kit.howGrid}>
              {steps.map((s, i) => (
                <div key={s.title} className={kit.step} data-step>
                  <div className={kit.stepText}>
                    <span className={kit.stepNo} aria-hidden="true">
                      [{String(i + 1).padStart(2, "0")}]
                    </span>
                    <h3 className={kit.stepTitle}>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                  <div className={kit.stage} data-step-panel aria-hidden="true">
                    <span className={kit.corners}>
                      <span />
                    </span>
                    {s.panel}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={kit.flow} aria-labelledby="flow-heading">
          <div className={kit.wrap}>
            <div className={kit.head}>
              <p className={kit.label}>
                <b>[03]</b> {t("Por dentro", "Inside")}
              </p>
              <h2 id="flow-heading" className={kit.sectionTitle}>
                {lang === "pt" ? (
                  <>
                    Lê a <span className={kit.ichip}>{ICON.camera}</span> foto e responde em <span className={kit.ichip}>{ICON.speaker}</span> voz alta
                  </>
                ) : (
                  <>
                    Reads the <span className={kit.ichip}>{ICON.camera}</span> photo and answers <span className={kit.ichip}>{ICON.speaker}</span> out loud
                  </>
                )}
              </h2>
              <p className={kit.sectionLead}>
                {t(
                  "O texto é lido e a foto é descrita no próprio navegador, frase por frase, no ritmo do seu leitor de tela. Para remédios, dinheiro e travessias, ele lembra de confirmar com uma pessoa.",
                  "The text is read and the photo described in the browser itself, sentence by sentence, at the pace of your screen reader. For medicine, money and crossing roads, it reminds you to check with a person.",
                )}
              </p>
            </div>
            <div className={kit.diagram} aria-hidden="true">
              <ul className={kit.nodes}>
                {inputs.map((n) => (
                  <li key={n.label} className={kit.node}>
                    {n.icon}
                    {n.label}
                  </li>
                ))}
              </ul>
              <span className={kit.vwire} />
              <svg className={kit.wires} viewBox="0 0 100 100" preserveAspectRatio="none">
                {wires(inputs.length, false).map((d) => (
                  <g key={d}>
                    <path className={kit.wireBase} d={d} pathLength={100} vectorEffect="non-scaling-stroke" data-wire />
                    <path className={kit.wirePulse} d={d} pathLength={100} vectorEffect="non-scaling-stroke" />
                  </g>
                ))}
              </svg>
              <div className={kit.hub}>
                <span className={kit.hubMark}>
                  <Mark className={styles.hubLogo} eye="#000" />
                </span>
                Lumos
              </div>
              <svg className={kit.wires} viewBox="0 0 100 100" preserveAspectRatio="none">
                {wires(outputs.length, true).map((d) => (
                  <g key={d}>
                    <path className={kit.wireBase} d={d} pathLength={100} vectorEffect="non-scaling-stroke" data-wire />
                    <path className={kit.wirePulse} d={d} pathLength={100} vectorEffect="non-scaling-stroke" />
                  </g>
                ))}
              </svg>
              <span className={kit.vwire} />
              <ul className={kit.nodes}>
                {outputs.map((n) => (
                  <li key={n.label} className={kit.node}>
                    {n.icon}
                    {n.label}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className={kit.marquee} aria-hidden="true">
            <div className={kit.marqueeTrack}>
              {[...chips, ...chips].map((c, i) => (
                <span key={i} className={kit.node}>
                  {c}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className={kit.numbers} aria-labelledby="privacy-heading">
          <div className={kit.wrap}>
            <div className={kit.head}>
              <p className={kit.label}>
                <b>[04]</b> {t("Privacidade", "Privacy")}
              </p>
              <h2 id="privacy-heading" className={kit.sectionTitle}>
                {lang === "pt" ? (
                  <>
                    Sua foto <span className={kit.accent}>não sai do aparelho</span>
                  </>
                ) : (
                  <>
                    Your photo <span className={kit.accent}>stays on your device</span>
                  </>
                )}
              </h2>
            </div>
            <ol className={kit.rail} data-rail>
              <li className={kit.railLine} aria-hidden="true">
                <span className={kit.railMark} data-rail-mark />
              </li>
              {facts.map((f) => (
                <li key={f.en} className={kit.figure}>
                  <span className={kit.srOnly}>
                    {f.value}
                    {f.suffix}
                  </span>
                  <span className={kit.figureValue} aria-hidden="true" data-count={f.value} data-suffix={f.suffix}>
                    {f.value}
                    {f.suffix}
                  </span>
                  <span className={kit.figureLabel}>{t(f.pt, f.en)}</span>
                  <span className={kit.figureNote}>{t(f.notePt, f.noteEn)}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={kit.close} aria-labelledby="try-heading">
          <div className={kit.closeStage} data-expand>
            <div className={kit.mesh} aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <div className={kit.dots} aria-hidden="true" />
            <div className={kit.closeCard}>
              <span className={kit.closeMark} aria-hidden="true">
                <span className={kit.corners}>
                  <span />
                </span>
                <Mark />
              </span>
              <h2 id="try-heading" className={kit.closeTitle}>
                {t("Teste com quatro fotos de exemplo", "Try it with four example photos")}
              </h2>
              <p className={kit.closeText}>
                {t(
                  "Sem instalar nada. As fotos de exemplo respondem na hora; as suas, depois de baixar o modelo uma vez.",
                  "Nothing to install. The example photos answer straight away; your own, once the model has downloaded.",
                )}
              </p>
              <div className={kit.ctaRow}>
                <Link href={demo} className={kit.cta}>
                  {t("Testar a demo", "Try the demo")}
                </Link>
                <a href={github} className={kit.textLink}>
                  {t("Ver o código no GitHub", "See the code on GitHub")}
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className={kit.footer}>
        <div className={`${kit.wrap} ${kit.footRow}`}>
          <span className={kit.footBrand}>Lumos</span>
          <span>{t("A foto não sai do aparelho.", "The photo never leaves the device.")}</span>
          <a href={github}>{t("Código no GitHub", "Code on GitHub")}</a>
        </div>
        <p className={kit.wordmark} data-word="Lumos" aria-hidden="true" data-wordmark />
      </footer>
    </>
  );
}
