import { btDB } from "../../BTDatabase";
import {
  BT_VOICE_SETTINGS_KEY,
  btNormalizeVoiceSettings,
  type BTVoiceSettings,
} from "./BTVoice.Types";

export type BTSpeechStatus = "idle" | "playing" | "paused";

export interface BTSpeechSnapshot {
  status: BTSpeechStatus;
  activeId: string | null;
  activeLabel?: string;
  error: string | null;
  unavailableVoiceNotice: string | null;
}

export interface BTSpeakOptions {
  id: string;
  text: string;
  label?: string;
  settings?: BTVoiceSettings;
}

const MAX_CHUNK_LENGTH = 180;

function decodeHtmlEntities(text: string): string {
  const named: Record<string, string> = {
    "&nbsp;": " ",
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&apos;": "'",
    "&mdash;": "—",
    "&ndash;": "–",
    "&hellip;": "…",
  };
  return text
    .replace(
      /&(?:nbsp|amp|lt|gt|quot|apos|mdash|ndash|hellip|#39);/gi,
      (entity) => named[entity.toLowerCase()] ?? entity,
    )
    .replace(/&#(\d+);/g, (_, code: string) => {
      const value = Number(code);
      return Number.isFinite(value) ? String.fromCodePoint(value) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => {
      const value = Number.parseInt(code, 16);
      return Number.isFinite(value) ? String.fromCodePoint(value) : "";
    });
}

export function btSpeechPlainText(input: string): string {
  if (typeof input !== "string" || !input.trim()) return "";
  let text = input.replace(/\r\n?/g, "\n");
  text = text.replace(/[\u200B-\u200D\uFEFF]/g, "");

  text = text.replace(/```[^\n]*\n?/g, "\n");
  text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1");
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
  text = text.replace(/<(?:https?:\/\/|mailto:)[^>]+>/gi, "");
  text = text.replace(/\b(?:https?:\/\/|www\.)\S+/gi, "");
  text = text.replace(/<[^>]+>/g, "");
  text = decodeHtmlEntities(text);

  text = text.replace(/^[ \t]*#{1,6}[ \t]*/gm, "");
  text = text.replace(/^[ \t]*>[ \t]?/gm, "");
  text = text.replace(/^[ \t]*([-*_])[ \t]*(?:\1[ \t]*){2,}$/gm, "");
  text = text.replace(
    /^[ \t]*\|?(?:[ \t]*:?-{2,}:?[ \t]*\|)+[ \t]*:?-{2,}:?[ \t]*\|?[ \t]*$/gm,
    "",
  );
  text = text.replace(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+/gm, "");
  text = text.replace(/^[ \t]*\[[ xX]\][ \t]*/gm, "");
  text = text.replace(/\t/g, " ");

  text = text.replace(/[*_~`]+/g, "");
  text = text.replace(/\|/g, " ");

  text = text
    .split("\n")
    .map((line) => line.replace(/[ \f\v]+/g, " ").trim())
    .join("\n");
  text = text.replace(/\n{3,}/g, "\n\n");
  text = text.replace(/[ ]+([.,!?;:])/g, "$1");
  return text.trim();
}

function splitOversizedPiece(piece: string, maxLength: number): string[] {
  const result: string[] = [];
  let remaining = piece.trim();
  while (remaining.length > maxLength) {
    let cut = -1;
    const window = remaining.slice(0, maxLength + 1);
    for (let i = window.length - 1; i > maxLength * 0.4; i--) {
      if (/[\s,;:—–-]/.test(window[i])) {
        cut = i;
        break;
      }
    }
    if (cut <= 0) cut = maxLength;
    const head = remaining.slice(0, cut).trim();
    if (head) result.push(head);
    remaining = remaining.slice(cut).trim();
  }
  if (remaining) result.push(remaining);
  return result;
}

function splitSentences(block: string): string[] {
  const matches = block.match(
    /[^.!?…]+(?:[.!?…]+["')\]]*\s*|$)|[.!?…]["')\]]*\s*/g,
  );
  return (matches ?? [block]).map((part) => part.trim()).filter(Boolean);
}

export function btSpeechChunks(
  text: string,
  maxLength = MAX_CHUNK_LENGTH,
): string[] {
  const normalized = text.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return [];
  const safeMax = Math.max(40, maxLength);
  const blocks = normalized.split(/\n+/).map((block) => block.trim()).filter(Boolean);
  const pieces: string[] = [];
  for (const block of blocks) {
    for (const sentence of splitSentences(block)) {
      if (sentence.length > safeMax) {
        pieces.push(...splitOversizedPiece(sentence, safeMax));
      } else {
        pieces.push(sentence);
      }
    }
  }

  const chunks: string[] = [];
  let current = "";
  for (const piece of pieces) {
    if (!piece) continue;
    if (!current) {
      current = piece;
      continue;
    }
    if (current.length + 1 + piece.length <= safeMax) {
      current = `${current} ${piece}`;
    } else {
      chunks.push(current);
      current = piece;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export function btSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined" &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

export function btListVoices(): SpeechSynthesisVoice[] {
  if (!btSpeechSupported()) return [];
  try {
    return window.speechSynthesis.getVoices();
  } catch {
    return [];
  }
}

function preferredLanguage(): string {
  if (typeof document !== "undefined" && document.documentElement.lang) {
    return document.documentElement.lang.toLowerCase();
  }
  if (typeof navigator !== "undefined" && navigator.language) {
    return navigator.language.toLowerCase();
  }
  return "";
}

export function btResolveVoice(
  settings: Pick<BTVoiceSettings, "voiceURI" | "favoriteVoiceURIs">,
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  if (settings.voiceURI) {
    const selected = voices.find((voice) => voice.voiceURI === settings.voiceURI);
    if (selected) return selected;
  }
  for (const uri of settings.favoriteVoiceURIs) {
    const favorite = voices.find((voice) => voice.voiceURI === uri);
    if (favorite) return favorite;
  }
  const language = preferredLanguage();
  if (language) {
    const base = language.split("-")[0];
    const languageMatch =
      voices.find((voice) => voice.lang.toLowerCase() === language) ??
      voices.find((voice) => voice.lang.toLowerCase().startsWith(base));
    if (languageMatch) return languageMatch;
  }
  return voices.find((voice) => voice.default) ?? voices[0] ?? null;
}

export async function btLoadVoiceSettings(): Promise<BTVoiceSettings> {
  try {
    const row = await btDB.voiceSettings.get(BT_VOICE_SETTINGS_KEY);
    return btNormalizeVoiceSettings(row);
  } catch {
    return btNormalizeVoiceSettings(null);
  }
}

const IDLE_SNAPSHOT: BTSpeechSnapshot = {
  status: "idle",
  activeId: null,
  activeLabel: undefined,
  error: null,
  unavailableVoiceNotice: null,
};

let snapshot: BTSpeechSnapshot = IDLE_SNAPSHOT;
const listeners = new Set<() => void>();

let activeId: string | null = null;
let activeLabel: string | undefined;
let chunks: string[] = [];
let chunkIndex = 0;
let activeSettings: BTVoiceSettings | null = null;
let activeVoice: SpeechSynthesisVoice | null = null;
let runToken = 0;

function emit(patch: Partial<BTSpeechSnapshot>): void {
  snapshot = { ...snapshot, ...patch };
  for (const listener of listeners) listener();
}

function clearPlaybackState(next: BTSpeechSnapshot): void {
  activeId = null;
  activeLabel = undefined;
  chunks = [];
  chunkIndex = 0;
  activeSettings = null;
  activeVoice = null;
  snapshot = next;
  for (const listener of listeners) listener();
}

function cancelBrowserSpeech(): void {
  if (!btSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
  } catch {
    // Ignore browser speech cancellation failures.
  }
}

function finishSpeech(error: string | null = null): void {
  runToken += 1;
  if (error) {
    clearPlaybackState({ ...IDLE_SNAPSHOT, error });
  } else {
    clearPlaybackState({ ...IDLE_SNAPSHOT });
  }
}

function startChunk(token: number): void {
  if (token !== runToken) return;
  if (!btSpeechSupported()) {
    finishSpeech("Text-to-speech is not supported in this browser.");
    return;
  }
  if (chunkIndex >= chunks.length) {
    finishSpeech();
    return;
  }
  const settings = activeSettings;
  if (!settings) {
    finishSpeech();
    return;
  }

  const utterance = new SpeechSynthesisUtterance(chunks[chunkIndex]);
  utterance.rate = settings.rate;
  utterance.pitch = settings.pitch;
  if (activeVoice) {
    utterance.voice = activeVoice;
    utterance.lang = activeVoice.lang;
  } else {
    const lang = preferredLanguage();
    if (lang) utterance.lang = lang;
  }
  utterance.onend = () => {
    if (token !== runToken) return;
    chunkIndex += 1;
    startChunk(token);
  };
  utterance.onerror = (event) => {
    if (token !== runToken) return;
    const reason = event.error;
    if (reason === "canceled" || reason === "interrupted") return;
    finishSpeech("Speech could not continue in this browser.");
  };
  try {
    window.speechSynthesis.speak(utterance);
  } catch {
    finishSpeech("Speech could not start in this browser.");
  }
}

function restartCurrentChunk(): void {
  const token = ++runToken;
  cancelBrowserSpeech();
  startChunk(token);
}

export function btSpeak(options: BTSpeakOptions): boolean {
  if (!btSpeechSupported()) {
    snapshot = {
      ...IDLE_SNAPSHOT,
      error: "Text-to-speech is not supported in this browser.",
    };
    for (const listener of listeners) listener();
    return false;
  }
  const plain = btSpeechPlainText(options.text);
  const nextChunks = btSpeechChunks(plain);
  if (nextChunks.length === 0) return false;

  const settings = options.settings ?? btNormalizeVoiceSettings(null);
  const voices = btListVoices();
  const resolvedVoice = btResolveVoice(settings, voices);
  let notice: string | null = null;
  if (
    settings.voiceURI &&
    voices.length > 0 &&
    resolvedVoice &&
    resolvedVoice.voiceURI !== settings.voiceURI
  ) {
    notice = `The selected voice is unavailable. Using ${resolvedVoice.name} instead.`;
  }

  runToken += 1;
  const token = runToken;
  cancelBrowserSpeech();

  activeId = options.id;
  activeLabel = options.label;
  chunks = nextChunks;
  chunkIndex = 0;
  activeSettings = { ...settings };
  activeVoice = resolvedVoice;
  emit({
    status: "playing",
    activeId,
    activeLabel,
    error: null,
    unavailableVoiceNotice: notice,
  });
  startChunk(token);
  return true;
}

export function btPauseSpeech(): void {
  if (!btSpeechSupported() || snapshot.status !== "playing") return;
  try {
    window.speechSynthesis.pause();
  } catch {
    return;
  }
  emit({ status: "paused" });
}

export function btResumeSpeech(): void {
  if (!btSpeechSupported() || snapshot.status !== "paused") return;
  const token = runToken;
  try {
    window.speechSynthesis.resume();
  } catch {
    restartCurrentChunk();
    emit({ status: "playing" });
    return;
  }
  emit({ status: "playing" });
  window.setTimeout(() => {
    if (token !== runToken || snapshot.status !== "playing") return;
    if (!btSpeechSupported()) return;
    try {
      if (window.speechSynthesis.paused) {
        restartCurrentChunk();
      }
    } catch {
      restartCurrentChunk();
    }
  }, 250);
}

export function btStopSpeech(id?: string): void {
  if (id !== undefined && activeId !== id) return;
  if (activeId === null && snapshot.status === "idle" && !snapshot.error) return;
  runToken += 1;
  cancelBrowserSpeech();
  clearPlaybackState({ ...IDLE_SNAPSHOT });
}

export function btSubscribeSpeech(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function btGetSpeechSnapshot(): BTSpeechSnapshot {
  return snapshot;
}

export function btGetSpeechServerSnapshot(): BTSpeechSnapshot {
  return IDLE_SNAPSHOT;
}
