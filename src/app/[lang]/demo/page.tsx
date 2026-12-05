import { notFound } from "next/navigation";
import { hasLocale, pick } from "@/i18n/locales";
import { Prefs } from "@/ui/Prefs";
import { Lumos } from "../Lumos";
import styles from "../lumos.module.css";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = pick(lang);
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <svg className={styles.mark} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
            <circle cx="16" cy="16" r="15" fill="currentColor" />
            <path d="M5 16c3-5.5 6.7-8 11-8s8 2.5 11 8c-3 5.5-6.7 8-11 8s-8-2.5-11-8Z" fill="none" stroke="var(--ss-on-accent)" strokeWidth="2.25" strokeLinejoin="round" />
            <circle cx="16" cy="16" r="3.75" fill="var(--ss-on-accent)" />
          </svg>
          <h1 className={styles.title}>Lumos</h1>
        </div>
        <Prefs locale={lang} />
      </header>
      <p className={styles.intro}>
        {t(
          "Escolha uma foto, e o Lumos descreve a cena, lê o texto e responde perguntas sobre ela.",
          "Choose a photo, and Lumos describes the scene, reads the text and answers questions about it.",
        )}
      </p>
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
  );
}
