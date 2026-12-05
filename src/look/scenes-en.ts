// The example photos in English: the same recorded answers, said in English.
// Printed words are given as printed, so "read" stays true to the photo.

import type { Scene } from "./scenes";

type English = Pick<Scene, "title" | "describe" | "read"> & { readonly questions: Readonly<Record<string, { readonly text: string; readonly answer: string }>> };

export const SCENES_EN: Readonly<Record<string, English>> = {
  remedio: {
    title: "Medicine box",
    describe: `A medicine box on a light table, facing the camera and well lit. The box is white, with a blue band at the top and a red band at the bottom. The front says Dipirona Sódica, 500 milligrams, 10 tablets.
Confidence: high — sharp, well-lit photo.`,
    read: `Dipirona Sódica, 500 miligramas: dipyrone sodium, 500 milligrams. 10 comprimidos: 10 tablets. Uso oral, uso adulto: oral use, for adults. On the red band: venda sem prescrição médica, sold without a prescription. At the top, on the blue band: Laboratório Aurora. On the side: batch 24B117, made August 2025, expires August 2027.
Confidence: high — the text is sharp.`,
    questions: {
      validade: {
        text: "When does it expire?",
        answer: `It expires in August 2027, printed on the side as VAL 08/2027.
Confidence: high — the date is sharp.`,
      },
      dose: {
        text: "How much should I take?",
        answer: `The box doesn't show the dose. That is in the leaflet inside the box. If you take a photo of the leaflet, I'll read it to you. If in doubt, check with a pharmacist or your doctor.
Confidence: high — the front and side of the box don't give the dose.`,
      },
    },
  },
  conta: {
    title: "Electricity bill",
    describe: `A sheet of paper on a wooden table. It looks like an electricity bill. At the top, the name Energia Serra Azul. In the middle there is a box of figures and, below it, a barcode with a fold running across it.
Confidence: high — sharp photo, with a fold in the paper.`,
    read: `Energia Serra Azul. Bill for November 2026. Total to pay: 187 reais and 43 centavos. Due: 15 December 2026. Use: 212 kilowatt-hours. The barcode has a fold in the middle and some of its numbers can't be read.
Confidence: medium — the amount and due date are sharp, but the fold hides part of the barcode.`,
    questions: {
      vencimento: {
        text: "When is it due?",
        answer: `It's due on 15 December 2026, written in the middle box, next to the amount.
Confidence: high — the date is sharp.`,
      },
      codigo: {
        text: "Can I pay with the barcode?",
        answer: `Don't use the barcode in this photo. The fold covers some of the numbers, and I won't guess the missing ones. Unfold the paper and take another photo, or pay in the company's app.
Confidence: low — some of the numbers are hidden.`,
      },
    },
  },
  ponto: {
    title: "Bus stop sign",
    describe: `A pavement in daylight. Ahead, about three metres away, a post with a blue bus stop sign. Further back, on the left, a glass shelter with a bench. The road is to the left of the pavement. I can't see a bus or people near the stop. The distance is estimated from the photo: check the way with your cane or guide dog, because the photo doesn't show every low obstacle.
Confidence: medium — the distance is an estimate.`,
    read: `On the sign: Ponto de ônibus, bus stop. Line 415, Centro. Line 422, Rodoviária, the bus station. Below, in smaller letters: Rua das Acácias.
Confidence: high — the sign is sharp.`,
    questions: {
      linhas: {
        text: "Which buses stop here?",
        answer: `According to the sign, line 415 towards Centro and line 422 towards Rodoviária, the bus station. The sign doesn't show times.
Confidence: high — the numbers are sharp.`,
      },
      atravessar: {
        text: "Can I cross the road?",
        answer: `I can't tell whether it's safe to cross. The photo shows a single moment and not the whole road. Use the pedestrian crossing or the audible signal if there is one, and ask for help if you need it.
Confidence: high — one photo isn't enough to decide on a crossing.`,
      },
    },
  },
  preco: {
    title: "Price tag in dim light",
    describe: `A supermarket shelf in dim light. There are large packs, they look like rice, and a yellow tag on the edge of the shelf. The photo is dark and a little shaky.
Confidence: medium — the photo is dark.`,
    read: `I can read on the tag: Arroz tipo 1, 5 quilos, grade 1 rice, 5 kilos. The price can't be read for certain: it seems to start with 2 and end in 90 centavos, but the middle number is blurred. Bring the camera closer to the tag and, if you can, turn on the phone's torch.
Confidence: low — dark, shaky photo.`,
    questions: {
      preco: {
        text: "What's the price?",
        answer: `I can't read the price for certain, and I won't guess. Hold the camera a hand's width from the tag, keep it still for a second and try again with the torch on.
Confidence: low — the middle number is blurred.`,
      },
    },
  },
};

export const DEMO_FREE_QUESTION_EN =
  "This demo uses recorded answers, so only the suggested questions have one. With your own camera, in Settings, you can ask anything about your photo.";
