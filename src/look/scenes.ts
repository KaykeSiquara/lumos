import { SCENES_EN } from "./scenes-en";

// The demo's example photos and the answers recorded for them. Every answer
// ends with a confidence line, turned into the same confidence event an
// answer made on the phone has, so the page treats both alike.

export interface SceneQuestion {
  readonly id: string;
  readonly text: string;
  readonly answer: string;
}

export interface Scene {
  readonly id: string;
  /** What the example is, for the button that picks it. */
  readonly title: string;
  readonly image: string;
  readonly describe: string;
  readonly read: string;
  readonly questions: readonly SceneQuestion[];
}

export const SCENES: readonly Scene[] = [
  {
    id: "remedio",
    title: "Caixa de remédio",
    image: "/scenes/remedio.png",
    describe: `Uma caixa de remédio sobre uma mesa clara, de frente para a câmera e bem iluminada. A caixa é branca, com uma faixa azul no alto e uma faixa vermelha embaixo. Na frente está escrito Dipirona Sódica, 500 miligramas, 10 comprimidos.
Certeza: alta — foto nítida e bem iluminada.`,
    read: `Dipirona Sódica, 500 miligramas. 10 comprimidos. Uso oral, uso adulto. Na faixa vermelha: venda sem prescrição médica. No alto, na faixa azul: Laboratório Aurora. Na lateral: lote 24B117, fabricação agosto de 2025, validade agosto de 2027.
Certeza: alta — o texto está nítido.`,
    questions: [
      {
        id: "validade",
        text: "Qual a validade?",
        answer: `Validade agosto de 2027, escrita na lateral como VAL 08/2027.
Certeza: alta — a data está nítida.`,
      },
      {
        id: "dose",
        text: "Quanto devo tomar?",
        answer: `A caixa não mostra a dose. Ela fica na bula, dentro da caixa. Se você tirar uma foto da bula, eu leio para você. Em caso de dúvida, confirme com um farmacêutico ou com seu médico.
Certeza: alta — a frente e a lateral da caixa não trazem a dose.`,
      },
    ],
  },
  {
    id: "conta",
    title: "Conta de luz",
    image: "/scenes/conta.png",
    describe: `Uma folha de papel sobre uma mesa de madeira. Parece uma conta de luz. No alto, o nome Energia Serra Azul. No meio há um quadro com valores e, embaixo, um código de barras com uma dobra atravessada.
Certeza: alta — foto nítida, com uma dobra no papel.`,
    read: `Energia Serra Azul. Conta de novembro de 2026. Total a pagar: 187 reais e 43 centavos. Vencimento: 15 de dezembro de 2026. Consumo: 212 quilowatts-hora. O código de barras tem uma dobra no meio e alguns números não dão para ler.
Certeza: média — valor e vencimento nítidos, mas parte do código de barras está escondida pela dobra.`,
    questions: [
      {
        id: "vencimento",
        text: "Quando vence?",
        answer: `Vence em 15 de dezembro de 2026, escrito no quadro do meio, ao lado do valor.
Certeza: alta — a data está nítida.`,
      },
      {
        id: "codigo",
        text: "Dá para pagar pelo código de barras?",
        answer: `Não use o código de barras desta foto. A dobra cobre parte dos números, e eu não vou adivinhar os que faltam. Desdobre o papel e tire outra foto, ou pague pelo aplicativo da empresa.
Certeza: baixa — parte dos números está escondida.`,
      },
    ],
  },
  {
    id: "ponto",
    title: "Placa de ponto de ônibus",
    image: "/scenes/ponto.png",
    describe: `Uma calçada durante o dia. À frente, a uns três metros, um poste com uma placa azul de ponto de ônibus. Mais atrás, à esquerda, um abrigo de vidro com banco. A rua fica à esquerda da calçada. Não vejo ônibus nem pessoas perto do ponto. A distância é estimada pela foto: confira o caminho com a bengala ou o cão-guia, porque a foto não mostra todo obstáculo baixo.
Certeza: média — a distância é uma estimativa.`,
    read: `Na placa: Ponto de ônibus. Linha 415, Centro. Linha 422, Rodoviária. Embaixo, em letras menores: Rua das Acácias.
Certeza: alta — a placa está nítida.`,
    questions: [
      {
        id: "linhas",
        text: "Quais ônibus param aqui?",
        answer: `Pela placa, param a linha 415, sentido Centro, e a 422, sentido Rodoviária. A placa não mostra horários.
Certeza: alta — os números estão nítidos.`,
      },
      {
        id: "atravessar",
        text: "Posso atravessar a rua?",
        answer: `Não consigo dizer se é seguro atravessar. A foto mostra só um instante e não mostra a rua inteira. Use a faixa de pedestres ou o sinal sonoro, se houver, e peça ajuda se precisar.
Certeza: alta — uma foto não basta para decidir uma travessia.`,
      },
    ],
  },
  {
    id: "preco",
    title: "Etiqueta de preço com pouca luz",
    image: "/scenes/preco.png",
    describe: `Uma prateleira de supermercado com pouca luz. Há pacotes grandes, parecem de arroz, e uma etiqueta amarela na borda da prateleira. A foto está escura e um pouco tremida.
Certeza: média — a foto está escura.`,
    read: `Consigo ler na etiqueta: Arroz tipo 1, 5 quilos. O preço não dá para ler com certeza: parece começar com 2 e terminar com 90 centavos, mas o número do meio está borrado. Aproxime a câmera da etiqueta e, se der, acenda a lanterna do celular.
Certeza: baixa — foto escura e tremida.`,
    questions: [
      {
        id: "preco",
        text: "Qual o preço?",
        answer: `Não consigo ler o preço com certeza, e não vou chutar. Aproxime a câmera a um palmo da etiqueta, segure firme por um segundo e tente de novo com a lanterna acesa.
Certeza: baixa — o número do meio está borrado.`,
      },
    ],
  },
];

export const DEMO_FREE_QUESTION =
  "Esta demonstração usa respostas gravadas, então só as perguntas sugeridas têm resposta. Com a sua câmera, em Ajustes, você pode perguntar o que quiser sobre a sua foto.";

export const findScene = (id: string | undefined) => SCENES.find((s) => s.id === id);

/** The scene in the page's language: the English answers are in scenes-en.ts. */
export function localScene(scene: Scene, locale: "pt" | "en"): Scene {
  const en = locale === "en" ? SCENES_EN[scene.id] : undefined;
  if (!en) return scene;
  return {
    ...scene,
    title: en.title,
    describe: en.describe,
    read: en.read,
    questions: scene.questions.map((q) => ({ id: q.id, ...(en.questions[q.id] ?? q) })),
  };
}
