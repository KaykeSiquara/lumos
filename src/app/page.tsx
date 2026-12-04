import { Lumos } from "./Lumos";
import styles from "./lumos.module.css";

export default function Home() {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Lumos</h1>
      <p className={styles.intro}>Escolha uma foto, e o Lumos descreve a cena, lê o texto e responde perguntas sobre ela.</p>
      <Lumos />
      <section aria-labelledby="privacy-heading" className={styles.privacy}>
        <h2 id="privacy-heading">Sua foto não é guardada</h2>
        <p>
          No modo ao vivo, a foto é reduzida no seu aparelho e enviada só para responder à pergunta. O servidor não grava a foto nem as
          perguntas. Quando você apaga a foto ou fecha a página, ela some.
        </p>
        <p>
          O Lumos pode errar. Toda resposta diz o quanto ele tem certeza. Para remédios, dinheiro e travessias, confirme com uma pessoa.
        </p>
      </section>
    </main>
  );
}
