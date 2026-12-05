# Lumos

[English](README.md)

Um assistente visual para pessoas cegas ou com baixa visão. Você tira uma foto
e o Lumos descreve a cena, lê o texto e responde perguntas sobre ela, por texto
ou por voz. Toda resposta diz o quanto ele tem certeza.

Tudo roda no celular, dentro do navegador: a foto não vai para nenhum servidor,
não há conta, chave de API nem custo por pergunta.
**[siquara-lumos.vercel.app](https://siquara-lumos.vercel.app)** abre na demonstração,
com fotos de exemplo e respostas gravadas; em Ajustes, "Minha câmera" usa as
suas fotos.

## Como funciona no aparelho

- **Ler texto** usa o [Tesseract](https://github.com/naptha/tesseract.js) em
  WebAssembly, com o modelo de português servido pelo próprio site (cerca de
  5 MB na primeira vez). A certeza vem da confiança que o Tesseract dá a cada
  palavra: palavra que ele não leu bem vira "(ilegível)" em vez de chute, e
  isso baixa a certeza da resposta.
- **Descrever e perguntar** usam o
  [Qwen3.5-0.8B](https://huggingface.co/onnx-community/Qwen3.5-0.8B-ONNX), um
  modelo de visão pequeno, com o [Transformers.js](https://huggingface.co/docs/transformers.js)
  num web worker: WebGPU onde o navegador tem, WebAssembly onde não tem. O
  modelo tem cerca de 700 MB e só é baixado quando a pessoa pede, depois de
  saber o tamanho; fica no cache do navegador. O texto que o Tesseract leu com
  segurança vai junto da pergunta, porque um modelo desse tamanho enxerga a
  cena melhor do que lê letra miúda.
- **A certeza da descrição é decidida no código, não pelo modelo.** Um modelo
  de 0,8 bilhão de parâmetros não é "seguro" de nada, então a resposta dele
  sai com certeza média, ou baixa quando ele mesmo diz que não conseguiu ver.

## Feito primeiro para leitor de tela

A página foi pensada para TalkBack e VoiceOver, e depois para os olhos.

- **Uma coluna, poucos controles.** Escolher a foto, depois Descrever ou Ler
  texto, depois perguntar. Os botões principais têm 56 px de altura e ficam ao
  alcance do polegar.
- **O foco vai para o próximo passo.** Depois de escolher a foto, o foco vai
  para "Foto escolhida: …", logo antes das ações, e o leitor de tela avisa que
  a foto entrou.
- **A resposta é anunciada por frase, não por palavra.** O texto chega em
  streaming, mas a região viva recebe frases inteiras, uma atualização por vez,
  com início e fim anunciados. É o componente de streaming do
  [S-System](https://github.com/KaykeSiquara/s-system), que conta os anúncios
  nos próprios testes.
- **Voz para falar e para ouvir, se a pessoa quiser.** "Falar" usa o
  reconhecimento de voz do navegador onde ele existe e some onde não existe.
  Ler em voz alta com a voz do celular vem desligado, porque o leitor de tela
  já lê a resposta; serve para quem tem baixa visão e não usa leitor.
- **Vibração** quando a resposta termina, e outro padrão quando ela falha.
- **Texto maior e contraste mais forte** em Ajustes, guardados no aparelho. A
  opção "aumentar contraste" do sistema também vale. O zoom nunca é bloqueado.

## Honesto sobre o que não consegue ver

Toda resposta termina com um indicador de certeza: uma palavra, marcas
preenchidas e uma cor, para funcionar em escala de cinza e com leitor de tela.

As instruções ao modelo dizem para nunca inventar texto, números ou nomes e
nunca dizer quem é uma pessoa. Duas regras não ficam a cargo do modelo, porque
um modelo pequeno pode esquecê-las: quando a pergunta ou a resposta fala de
remédio, o Lumos acrescenta que a dose está na bula ou com o farmacêutico; quando
fala de rua ou semáforo, acrescenta que uma foto não basta para decidir uma
travessia. As respostas da demonstração seguem as mesmas regras: na etiqueta de
preço escura, a resposta é "Não consigo ler o preço com certeza, e não vou
chutar", com certeza baixa.

## Privacidade

A foto é reduzida no celular (1568 px no lado maior, JPEG) e lida ali mesmo. Ela
não sai do navegador: o servidor só entrega a página, os arquivos do Tesseract
e as respostas gravadas da demonstração, e o modelo vem do Hugging Face sem
nada da pessoa junto. "Apagar foto" tira a foto da página. Os ajustes ficam no
aparelho.

## Rodar

```sh
npm install
npm run dev
```

Abra http://localhost:3000. `npm run dev` e `npm run build` copiam os arquivos
do Tesseract de `node_modules` para `public/tesseract`. Não há chave nem
variável de ambiente obrigatória.

## Verificações

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e   # depois do build; na primeira vez: npx playwright install chromium
```

Os testes de unidade cobrem a certeza vinda do Tesseract (palavras ilegíveis,
foto sem texto), as notas de remédio e de travessia, o caminho de uma resposta
feita no aparelho (com um modelo falso), a linha de certeza das respostas
gravadas, a parada e a leitura do fluxo de eventos. Os testes com Playwright
rodam sobre o build de produção, em 1440 px e num celular: ler uma foto de
exemplo e fazer perguntas, anúncios por frase, parar, ajustes que sobrevivem ao
recarregar, uma foto da câmera lida de verdade pelo Tesseract no navegador, o
aviso de tamanho antes de baixar o modelo, nada de rolagem lateral com texto
maior e nenhuma violação no axe nos temas claro e escuro.

A rota da demonstração aceita 20 perguntas por minuto por endereço
(`LUMOS_REQUESTS_PER_MINUTE`), contadas na memória de cada instância.

## Tecnologias

Next.js 16 (App Router, route handler com streaming em NDJSON para a
demonstração), React 19, TypeScript estrito, Zod, Tesseract.js,
Transformers.js com Qwen3.5-0.8B, a Web Speech API e o
[S-System](https://github.com/KaykeSiquara/s-system). As fotos de exemplo são
ilustrações feitas para a demonstração; os arquivos-fonte estão em `design/`.

## O que falta

- Testar com TalkBack e VoiceOver em celulares de verdade, e com pessoas cegas
  ou com baixa visão.
- Medir o tempo de resposta e o uso de memória do modelo em celulares comuns.
  Até agora ele rodou no Chromium headless sem WebGPU, em duas threads de CPU de
  desktop: as primeiras palavras de uma descrição vieram em cerca de um minuto, a
  resposta inteira em nove.

## Licença

MIT
