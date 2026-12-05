import { Lumos } from "./Lumos";
import styles from "./lumos.module.css";

export default function Home() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <svg className={styles.mark} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
          <circle cx="16" cy="16" r="15" fill="currentColor" />
          <path d="M5 16c3-5.5 6.7-8 11-8s8 2.5 11 8c-3 5.5-6.7 8-11 8s-8-2.5-11-8Z" fill="none" stroke="var(--ss-on-accent)" strokeWidth="2.25" strokeLinejoin="round" />
          <circle cx="16" cy="16" r="3.75" fill="var(--ss-on-accent)" />
        </svg>
        <h1 className={styles.title}>Lumos</h1>
      </header>
      <p className={styles.intro}>Escolha uma foto, e o Lumos descreve a cena, lê o texto e responde perguntas sobre ela.</p>
      <Lumos />
      <section aria-labelledby="privacy-heading" className={styles.privacy}>
        <h2 id="privacy-heading">Sua foto não sai do aparelho</h2>
        <p>
          Com a sua câmera, o texto é lido e a foto é descrita aqui mesmo, no navegador. A foto e as perguntas não vão para nenhum servidor.
          Quando você apaga a foto ou fecha a página, ela some.
        </p>
        <p>
          O Lumos pode errar. Toda resposta diz o quanto ele tem certeza. Para remédios, dinheiro e travessias, confirme com uma pessoa.
        </p>
      </section>
    </main>
  );
}
