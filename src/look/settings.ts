"use client";

import { useEffect, useState } from "react";
import type { Mode } from "./types";

export interface Settings {
  readonly mode: Mode;
  /** Reads answers with the phone's voice. Off by default: a screen reader already reads them. */
  readonly speak: boolean;
  readonly vibrate: boolean;
  readonly largeText: boolean;
  readonly highContrast: boolean;
}

export const DEFAULT_SETTINGS: Settings = { mode: "demo", speak: false, vibrate: true, largeText: false, highContrast: false };
const KEY = "lumos-settings";

/** Kept on this device only. */
export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Settings> | null;
      // "live" was the old name of the camera mode.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reading localStorage has to wait for the browser
      if (saved) setSettings({ ...DEFAULT_SETTINGS, ...saved, mode: saved.mode === "device" || (saved.mode as string) === "live" ? "device" : "demo" });
    } catch {
      // A broken entry is replaced on the next change.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(settings));
    const root = document.documentElement;
    root.style.fontSize = settings.largeText ? "125%" : "";
    root.dataset.contrast = settings.highContrast ? "more" : "";
  }, [settings, loaded]);

  const update = (change: Partial<Settings>) => setSettings((s) => ({ ...s, ...change }));
  return [settings, update] as const;
}
