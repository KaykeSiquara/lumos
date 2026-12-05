"use client";

import { useEffect, useRef, useState } from "react";

// The Web Speech API is in Chrome, Edge and Safari under a prefix, and not in
// Firefox. Where it is missing, the Falar button is not shown at all.
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type RecognitionConstructor = new () => Recognition;

function recognitionConstructor(): RecognitionConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const ERRORS: Record<string, string> = {
  "not-allowed": "O navegador não deixou usar o microfone. Libere o acesso nas permissões do site.",
  "no-speech": "Não ouvi nada. Tente de novo, mais perto do microfone.",
  network: "O reconhecimento de voz precisa de internet.",
};

export function useSpeechInput(onText: (text: string) => void, lang = "pt-BR") {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const onTextRef = useRef(onText);

  useEffect(() => {
    onTextRef.current = onText;
  });

  useEffect(() => {
    // Known only in the browser, after the server render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(Boolean(recognitionConstructor()));
    return () => recognition.current?.stop();
  }, []);

  function toggle() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const Ctor = recognitionConstructor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (event) => {
      const text = Array.from(event.results, (result) => result[0]?.transcript ?? "").join("");
      onTextRef.current(text);
    };
    r.onerror = (event) => setError(ERRORS[event.error] ?? "Não consegui ouvir. Tente de novo.");
    r.onend = () => setListening(false);
    recognition.current = r;
    setError("");
    setListening(true);
    r.start();
  }

  return { supported, listening, error, toggle };
}
