// Fixed messages that come from the engines (Tesseract, the on-phone model,
// the speech input, the server) in Portuguese, in English for /en.

import type { Locale } from "./locales";

const EN: Record<string, string> = {
  "O modelo não disse o quanto tem certeza.": "The model didn't say how sure it is.",
  "Resposta de um modelo pequeno, feito para rodar no celular: confira o que for importante":
    "An answer from a small model made to run on a phone: check anything important",
  "O modelo disse que não conseguiu ver bem": "The model said it couldn't see well",
  "Escreva a pergunta.": "Write the question.",
  "Não consegui ler a foto. Tente de novo.": "I couldn't read the photo. Try again.",
  "O modelo parou no meio da resposta. Tente de novo.": "The model stopped halfway through the answer. Try again.",
  "O modelo não respondeu. Tente de novo.": "The model didn't answer. Try again.",
  "Não encontrei texto que eu consiga ler nesta foto. Tente aproximar o celular, com mais luz e a câmera parada.":
    "I found no text I can read in this photo. Try bringing the phone closer, with more light and the camera still.",
  "Nenhum texto legível": "No readable text",
  "O texto está nítido": "The text is sharp",
  "Parte do texto não deu para ler": "Part of the text couldn't be read",
  "Parte do texto saiu pouco nítida": "Part of the text is blurry",
  "O texto está difícil de ler; confira": "The text is hard to read; check it",
  "Não foi possível preparar a foto.": "The photo couldn't be prepared.",
  "O navegador não conseguiu iniciar o modelo. Recarregue a página e tente de novo.": "The browser couldn't start the model. Reload the page and try again.",
  "O navegador não deixou usar o microfone. Libere o acesso nas permissões do site.": "The browser didn't allow the microphone. Allow it in the site's permissions.",
  "Não ouvi nada. Tente de novo, mais perto do microfone.": "I didn't hear anything. Try again, closer to the microphone.",
  "O reconhecimento de voz precisa de internet.": "Speech recognition needs an internet connection.",
  "Não consegui ouvir. Tente de novo.": "I couldn't hear. Try again.",
  "Pedido inválido.": "Invalid request.",
};

/** Identity on /pt; on /en, the English for a known message, else the message as it came. */
export const messageText = (locale: Locale) => (text: string) => (locale === "en" ? (EN[text] ?? text) : text);
