import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale, pick } from "@/i18n/locales";
import { localScene, SCENES } from "@/look/scenes";
import { LandingMotion } from "@/ui/LandingMotion";
import { Prefs } from "@/ui/Prefs";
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

  return (
    <>
      <LandingMotion />
      <header className={styles.top}>
        <div className={styles.topWrap}>
          <span className={styles.brand}>
            <svg className={styles.mark} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
              <circle cx="16" cy="16" r="15" fill="currentColor" />
              <path d="M5 16c3-5.5 6.7-8 11-8s8 2.5 11 8c-3 5.5-6.7 8-11 8s-8-2.5-11-8Z" fill="none" stroke="var(--ss-on-accent)" strokeWidth="2.25" strokeLinejoin="round" />
              <circle cx="16" cy="16" r="3.75" fill="var(--ss-on-accent)" />
            </svg>
            Lumos
          </span>
          <nav className={styles.nav} aria-label={t("Seções", "Sections")}>
            <a href="#como-funciona">{t("Como funciona", "How it works")}</a>
            <Link href={demo}>{t("Demonstração", "Demo")}</Link>
          </nav>
          <Prefs locale={lang} />
        </div>
      </header>

      <main>
        <section className={styles.hero} aria-labelledby="hero-heading">
          <div className={styles.heroMedia} aria-hidden="true">
            <picture data-hero-bg>
              <source media="(max-width: 39.99rem)" srcSet="/img/photo-f90068275-780x975.webp" />
              <img
                src="/img/photo-f90068275.webp"
                srcSet="/img/photo-f90068275-500.webp 500w, /img/photo-f90068275-960.webp 960w, /img/photo-f90068275-1280.webp 1280w, /img/photo-f90068275.webp 1920w"
                sizes="100vw"
                width={1920}
                height={1280}
                alt=""
                fetchPriority="high"
                decoding="async"
              />
            </picture>
          </div>

          <div className={`${styles.wrap} ${styles.heroCopy}`}>
            <p className={styles.eyebrow} data-enter>
              {t("A foto não sai do aparelho", "The photo never leaves the device")}
            </p>
            <h1 id="hero-heading" className={styles.headline} data-enter>
              {lang === "pt" ? (
                <>
                  Assistente visual para pessoas <span className={styles.mark2}>cegas ou com baixa visão</span>
                </>
              ) : (
                <>
                  A visual assistant for <span className={styles.mark2}>blind and low-vision</span> people
                </>
              )}
            </h1>
            <p className={styles.lead} data-enter>
              {t(
                "Tire uma foto de um rótulo, de uma conta ou de uma placa. O Lumos lê o texto, descreve a cena e responde o que você perguntar, no ritmo do seu leitor de tela.",
                "Take a photo of a label, a bill or a sign. Lumos reads the text, describes the scene and answers your questions, at the pace of your screen reader.",
              )}
            </p>
            <div className={styles.ctaRow} data-enter>
              <Link href={demo} className={styles.cta}>
                {t("Testar a demo", "Try the demo")}
              </Link>
              <a href="#como-funciona" className={styles.ctaGhost}>
                {t("Ver como funciona", "See how it works")}
              </a>
            </div>
          </div>

          <div className={`${styles.wrap} ${styles.heroFrame}`} data-rise>
            <figure className={styles.frame} data-enter aria-hidden="true">
              <Image className={styles.framePhoto} src={bill.image} alt="" width={1200} height={900} sizes="(min-width: 64rem) 26rem, 90vw" priority />
              <figcaption className={styles.frameAnswer}>
                <span className={styles.frameTask}>{t("Ler texto", "Read text")}</span>
                <span className={styles.said}>{firstSentences(billRead.body, 4)}</span>
                <Sure level={billRead.level} label={sureLabel[billRead.level]} />
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="como-funciona" className={styles.how} aria-labelledby="how-heading" data-steps>
          <div className={styles.wrap}>
            <div className={styles.howHead}>
              <p className={styles.kicker}>{t("Passo a passo", "Step by step")}</p>
              <h2 id="how-heading" className={styles.sectionTitle}>
                {lang === "pt" ? (
                  <>
                    Como funciona, <span className={styles.underline}>em três passos</span>
                  </>
                ) : (
                  <>
                    How it works, <span className={styles.underline}>in three steps</span>
                  </>
                )}
              </h2>
              {/* Desktop with motion only: a quiet sign that the steps move with the scroll. */}
              <span className={styles.scrollCue} data-scroll-hint aria-hidden="true" />
            </div>
            <div className={styles.steps}>
              <span className={styles.progress} aria-hidden="true">
                <span data-step-progress />
              </span>
              {steps.map((s, i) => (
                <div key={s.title} className={styles.step} data-step>
                  <div className={styles.stepText}>
                    <span className={styles.stepNumber} aria-hidden="true">
                      {i + 1}
                    </span>
                    <h3 className={styles.stepTitle}>{s.title}</h3>
                    <p>{s.text}</p>
                  </div>
                  <div className={styles.panel} data-step-panel aria-hidden="true">
                    {s.panel}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.privacy} aria-labelledby="privacy-heading">
          <div className={`${styles.wrap} ${styles.privacyWrap}`}>
            <div className={styles.privacyHead}>
              <p className={styles.kicker}>{t("Privacidade", "Privacy")}</p>
              <h2 id="privacy-heading" className={styles.sectionTitle}>
                {lang === "pt" ? (
                  <>
                    Sua foto <span className={styles.mark2}>não sai do aparelho</span>
                  </>
                ) : (
                  <>
                    Your photo <span className={styles.mark2}>stays on your device</span>
                  </>
                )}
              </h2>
            </div>
            <ul className={styles.facts}>
              <li>
                <strong>{t("Nada vai para servidor", "Nothing goes to a server")}</strong>
                {t(
                  "Com a sua câmera, o texto é lido e a foto é descrita no navegador. Ao apagar a foto ou fechar a página, ela some.",
                  "With your camera, the text is read and the photo described in the browser. Delete the photo or close the page, and it is gone.",
                )}
              </li>
              <li>
                <strong>{t("Ele diz quando pode errar", "It says when it may be wrong")}</strong>
                {t("Toda resposta traz o grau de certeza, em palavras, nunca só em cor.", "Every answer carries how sure it is, in words, never only in colour.")}
              </li>
              <li>
                <strong>{t("Avisos onde importa", "Warnings where they matter")}</strong>
                {t("Para remédios, dinheiro e travessias, ele lembra de confirmar com uma pessoa.", "For medicine, money and crossing roads, it reminds you to check with a person.")}
              </li>
            </ul>
          </div>
        </section>

        <section className={styles.close} aria-labelledby="try-heading">
          <div className={styles.closeMedia} data-expand aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element -- the sizes are already cut */}
            <img
              src="/img/photo-f61852721.webp"
              srcSet="/img/photo-f61852721-500.webp 500w, /img/photo-f61852721-960.webp 960w, /img/photo-f61852721.webp 1280w"
              sizes="100vw"
              width={1280}
              height={853}
              alt=""
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className={styles.closeCard}>
            <h2 id="try-heading" className={styles.closeTitle}>
              {t("Teste com quatro fotos de exemplo", "Try it with four example photos")}
            </h2>
            <p className={styles.closeText}>
              {t("Sem instalar nada. As fotos de exemplo respondem na hora; as suas, depois de baixar o modelo uma vez.", "Nothing to install. The example photos answer straight away; your own, once the model has downloaded.")}
            </p>
            <div className={styles.ctaRow}>
              <Link href={demo} className={`${styles.cta} ${styles.ctaSolid}`}>
                {t("Testar a demo", "Try the demo")}
              </Link>
              <a href={github} className={styles.textLink}>
                {t("Ver o código no GitHub", "See the code on GitHub")}
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.wrap} ${styles.footRow}`}>
          <span className={styles.footBrand}>Lumos</span>
          <a href={github}>{t("Código no GitHub", "Code on GitHub")}</a>
        </div>
        <p className={`${styles.wrap} ${styles.credits}`}>
          {t("Fotos", "Photos")}: <a href="https://commons.wikimedia.org/wiki/File:Sunflowers_field_in_Cholula.jpg">Lizbeth Vargas Cabrera</a> (
          <a href="https://creativecommons.org/licenses/by-sa/4.0">CC BY-SA 4.0</a>),{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Through_the_leaves_(Unsplash).jpg">Devil_Jameson</a> (CC0), Wikimedia Commons
        </p>
        <p className={styles.wordmark} data-word="Lumos" aria-hidden="true" />
      </footer>
    </>
  );
}
