"use client";

import { useEffect, useState } from "react";
import { btListVoices, btSpeechSupported } from "./BTVoice.Speech";

export function useBTVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      if (cancelled) return;
      setVoices(btListVoices());
    };

    const timer = window.setTimeout(load, 0);
    const synth = btSpeechSupported() ? window.speechSynthesis : null;
    synth?.addEventListener("voiceschanged", load);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      synth?.removeEventListener("voiceschanged", load);
    };
  }, []);

  return voices;
}
