import { notFound } from "next/navigation";
import { hasLocale, pick } from "@/i18n/locales";
import Link from "next/link";
import { LandingMotion } from "@/ui/LandingMotion";
import { Prefs } from "@/ui/Prefs";
import kit from "@/ui/kit.module.css";
import land from "../landing.module.css";
import { Lumos } from "../Lumos";
import styles from "../lumos.module.css";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = pick(lang);
  return (
    <div className={`${kit.shell} ${styles.shell}`}>
      <LandingMotion />
      <header className={land.top}>
        <div className={land.topWrap}>
          <Link href={`/${lang}`} className={`${land.brand} ${styles.homeLink}`}>
            <svg className={land.mark} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
              <circle cx="16" cy="16" r="15" fill="currentColor" />
              <path d="M5 16c3-5.5 6.7-8 11-8s8 2.5 11 8c-3 5.5-6.7 8-11 8s-8-2.5-11-8Z" fill="none" stroke="var(--ss-on-accent)" strokeWidth="2.25" strokeLinejoin="round" />
              <circle cx="16" cy="16" r="3.75" fill="var(--ss-on-accent)" />
            </svg>
            Lumos
          </Link>
          <Prefs locale={lang} />
        </div>
      </header>
      <div className={kit.backdrop} aria-hidden="true">
        <div className={kit.mesh}>
          <span />
          <span />
          <span />
        </div>
        <div className={kit.dots} />
      </div>
      <main className={styles.page}>
        <div className={kit.demoHead}>
          <p className={kit.chip} data-enter>
            {t("A foto não sai do aparelho", "The photo stays on your device")}
          </p>
          <h1 className={kit.demoTitle} data-enter>
            {lang === "pt" ? (
              <>
                Escolha uma foto e <em className={kit.accent}>ouça o que tem nela</em>
              </>
            ) : (
              <>
                Choose a photo and <em className={kit.accent}>hear what is in it</em>
              </>
            )}
          </h1>
          <p className={kit.demoLead} data-enter>
            {t(
              "O Lumos descreve a cena, lê o texto e responde perguntas sobre a foto.",
              "Lumos describes the scene, reads the text and answers questions about the photo.",
            )}
          </p>
        </div>
        <Lumos locale={lang} />
        <section aria-labelledby="privacy-heading" className={styles.privacy}>
          <h2 id="privacy-heading">{t("Sua foto não sai do aparelho", "Your photo stays on your device")}</h2>
          <p>
            {t(
              "Com a sua câmera, o texto é lido e a foto é descrita aqui mesmo, no navegador. A foto e as perguntas não vão para nenhum servidor. Quando você apaga a foto ou fecha a página, ela some.",
              "With your camera, the text is read and the photo described right here, in the browser. The photo and the questions go to no server. When you delete the photo or close the page, it is gone.",
            )}
          </p>
          <p>
            {t(
              "O Lumos pode errar. Toda resposta diz o quanto ele tem certeza. Para remédios, dinheiro e travessias, confirme com uma pessoa.",
              "Lumos can be wrong. Every answer says how sure it is. For medicine, money and crossing roads, check with a person.",
            )}
          </p>
        </section>
      </main>
      <footer className={kit.footer}>
        <div className={`${kit.wrap} ${kit.footRow}`}>
          <span className={kit.footBrand}>Lumos</span>
          <span>{t("A foto não sai do aparelho.", "The photo stays on your device.")}</span>
          <a href="https://github.com/KaykeSiquara/lumos">{t("Código no GitHub", "Code on GitHub")}</a>
        </div>
        <p className={kit.wordmark} data-word="Lumos" aria-hidden="true" data-wordmark />
      </footer>
    </div>
  );
}
