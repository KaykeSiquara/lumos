# Lumos

[English](README.md)

Um assistente visual para pessoas cegas ou com baixa visão. Você tira uma foto
e o Lumos descreve a cena, lê o texto e responde perguntas sobre ela, por texto
ou por voz. Toda resposta diz o quanto ele tem certeza.

A demonstração usa fotos de exemplo e respostas gravadas: funciona sem chave de
API e não gasta nada: **[lumos-kaykesiquara.vercel.app](https://lumos-kaykesiquara.vercel.app)**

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

O modelo termina toda resposta com uma linha como "Certeza: baixa — foto
escura". O servidor tira essa linha do texto durante o streaming, então ela
nunca é lida como parte da resposta, e a página mostra um indicador de certeza:
uma palavra, marcas preenchidas e uma cor, para funcionar em escala de cinza e
com leitor de tela.

As instruções ao modelo dizem para nunca inventar texto que ele não consegue
ler, dizer qual parte não dá para ler e como tirar uma foto melhor, não sugerir
dose que não esteja na caixa do remédio, dizer que uma foto não basta para
decidir uma travessia e nunca identificar pessoas. As respostas da
demonstração seguem as mesmas regras: na etiqueta de preço escura, a resposta é
"Não consigo ler o preço com certeza, e não vou chutar", com certeza baixa.

## Privacidade

No modo ao vivo, a foto é reduzida no celular (1568 px no lado maior, JPEG) e
vai junto de cada pergunta. O servidor não grava a foto em lugar nenhum: ela
existe só durante o pedido e some quando a resposta termina. "Apagar foto" tira
a foto da página. Os ajustes ficam no aparelho; a chave da API não é guardada,
nem nele.

## Rodar

```sh
npm install
npm run dev
```

Abra http://localhost:3000. O modo ao vivo chama o Claude Sonnet 5.5 com a
chave digitada em Ajustes, enviada num cabeçalho do pedido. Para um deploy usar
a própria chave, defina `ANTHROPIC_API_KEY` e `LUMOS_SERVER_KEY=on` (veja
`.env.example`). Não faça isso num deploy público: qualquer pessoa poderia
gastar a chave.

## Verificações

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e   # depois do build; na primeira vez: npx playwright install chromium
```

Os testes de unidade cobrem a linha de certeza (escondida mesmo quando chega
partida em pedaços), as respostas gravadas, a parada, a leitura do fluxo de
eventos e o limite de uso. Os testes com Playwright rodam sobre o build de
produção, em 1440 px e num celular: ler uma foto e fazer perguntas, anúncios
por frase, parar, ajustes que sobrevivem ao recarregar, foto tirada no modo ao
vivo, nada de rolagem lateral com texto maior e nenhuma violação no axe nos
temas claro e escuro.

A API aceita 20 perguntas por minuto por endereço
(`LUMOS_REQUESTS_PER_MINUTE`), contadas na memória de cada instância.

## Tecnologias

Next.js 16 (App Router, route handler com streaming em NDJSON), React 19,
TypeScript estrito, Zod, o SDK TypeScript da Anthropic, a Web Speech API e o
[S-System](https://github.com/KaykeSiquara/s-system). As fotos de exemplo são
ilustrações feitas para a demonstração; os arquivos-fonte estão em `design/`.

## O que falta

- Testar com TalkBack e VoiceOver em celulares de verdade, e com pessoas cegas
  ou com baixa visão.
- A primeira execução do modo ao vivo com uma chave de verdade.

## Licença

MIT
