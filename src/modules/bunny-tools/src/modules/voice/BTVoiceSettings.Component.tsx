"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Gauge,
  RotateCcw,
  Star,
  Volume2,
} from "lucide-react";
import {
  BT_VOICE_PITCH_MAX,
  BT_VOICE_PITCH_MIN,
  BT_VOICE_RATE_MAX,
  BT_VOICE_RATE_MIN,
  BT_VOICE_SETTINGS_DEFAULTS,
  type BTVoiceSettingsPatch,
} from "./BTVoice.Types";
import { btSpeechSupported, btStopSpeech } from "./BTVoice.Speech";
import { useBTVoices } from "./BTVoice.Voices";
import { useBTVoiceSettings } from "./BTVoiceSettings.Context";
import { BTReadAloudButton } from "./BTVoice.Controls";

const PREVIEW_ID = "bt-voice-settings-preview";
const DEFAULT_SAMPLE = "Hello! This is how I sound in Bunny Tools.";

export function BTVoiceSettingsComponent() {
  const { voiceSettings, updateVoiceSettings, resetVoiceSettings } =
    useBTVoiceSettings();
  const voices = useBTVoices();
  const [supported, setSupported] = useState(false);
  const [rateDraft, setRateDraft] = useState(voiceSettings.rate);
  const [pitchDraft, setPitchDraft] = useState(voiceSettings.pitch);
  const [sampleText, setSampleText] = useState(DEFAULT_SAMPLE);
  const [saved, setSaved] = useState(false);
  const pendingRef = useRef<BTVoiceSettingsPatch>({});
  const timerRef = useRef<number | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSupported(btSpeechSupported());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    // Mirror persisted slider values when the settings row loads or resets.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRateDraft(voiceSettings.rate);
    setPitchDraft(voiceSettings.pitch);
  }, [voiceSettings.rate, voiceSettings.pitch]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
      const pending = pendingRef.current;
      if (Object.keys(pending).length > 0) {
        void updateVoiceSettings(pending);
      }
      btStopSpeech(PREVIEW_ID);
    },
    [updateVoiceSettings],
  );

  const flashSaved = () => {
    setSaved(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => setSaved(false), 1800);
  };

  const stopPreview = () => {
    btStopSpeech(PREVIEW_ID);
  };

  const savePatch = async (patch: BTVoiceSettingsPatch) => {
    stopPreview();
    await updateVoiceSettings(patch);
    flashSaved();
  };

  const schedulePatch = (patch: BTVoiceSettingsPatch) => {
    stopPreview();
    pendingRef.current = { ...pendingRef.current, ...patch };
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const pending = pendingRef.current;
      pendingRef.current = {};
      timerRef.current = null;
      if (Object.keys(pending).length === 0) return;
      void updateVoiceSettings(pending).then(flashSaved);
    }, 250);
  };

  const favorites = useMemo(
    () => new Set(voiceSettings.favoriteVoiceURIs),
    [voiceSettings.favoriteVoiceURIs],
  );

  const sortedVoices = useMemo(() => {
    return voices
      .map((voice, index) => ({ voice, index }))
      .sort((a, b) => {
        const aStar = favorites.has(a.voice.voiceURI) ? 0 : 1;
        const bStar = favorites.has(b.voice.voiceURI) ? 0 : 1;
        return aStar - bStar || a.index - b.index;
      })
      .map((entry) => entry.voice);
  }, [voices, favorites]);

  const selectedVoice = voices.find(
    (voice) => voice.voiceURI === voiceSettings.voiceURI,
  );
  const selectedMissing = Boolean(
    voiceSettings.voiceURI && voices.length > 0 && !selectedVoice,
  );

  const previewSettings = useMemo(
    () => ({
      ...voiceSettings,
      rate: rateDraft,
      pitch: pitchDraft,
    }),
    [voiceSettings, rateDraft, pitchDraft],
  );

  const toggleFavorite = (voiceURI: string) => {
    const current = voiceSettings.favoriteVoiceURIs;
    const next = current.includes(voiceURI)
      ? current.filter((uri) => uri !== voiceURI)
      : [...current, voiceURI];
    void savePatch({ favoriteVoiceURIs: next });
  };

  const removeFavorite = (voiceURI: string) => {
    void savePatch({
      favoriteVoiceURIs: voiceSettings.favoriteVoiceURIs.filter(
        (uri) => uri !== voiceURI,
      ),
    });
  };

  const handleReset = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    pendingRef.current = {};
    stopPreview();
    setRateDraft(BT_VOICE_SETTINGS_DEFAULTS.rate);
    setPitchDraft(BT_VOICE_SETTINGS_DEFAULTS.pitch);
    void resetVoiceSettings().then(flashSaved);
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header>
        <div className="flex items-center gap-2 text-[#92400e]">
          <Volume2 className="h-5 w-5" />
          <h1 className="text-xl font-bold text-[#2a2118]">Voice Settings</h1>
        </div>
        <p className="mt-2 text-sm text-[#8a7960]">
          Choose the browser voice used for read-aloud in Bunny Tools. These
          settings apply only to Bunny Tools and are stored locally in this
          browser.
        </p>
      </header>

      {!supported && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          Text-to-speech is not supported in this browser. Voice selection and
          preview are disabled.
        </div>
      )}

      <section className="bt-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#2a2118]">Voice</h2>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset defaults
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <select
            value={voiceSettings.voiceURI ?? ""}
            onChange={(event) =>
              void savePatch({
                voiceURI: event.target.value || undefined,
              })
            }
            aria-label="Browser voice"
            className="bt-focus min-w-0 flex-1 rounded-lg border border-[#ece2d0] bg-white px-3 py-2 text-sm text-[#2a2118]"
          >
            <option value="">Browser default</option>
            {selectedMissing && voiceSettings.voiceURI && (
              <option value={voiceSettings.voiceURI}>
                Unavailable: {voiceSettings.voiceURI}
              </option>
            )}
            {sortedVoices.map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {favorites.has(voice.voiceURI) ? "★ " : ""}
                {voice.name} ({voice.lang})
                {voice.localService ? " · Local" : " · Online"}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              if (voiceSettings.voiceURI) {
                toggleFavorite(voiceSettings.voiceURI);
              }
            }}
            disabled={!voiceSettings.voiceURI}
            title={
              voiceSettings.voiceURI
                ? favorites.has(voiceSettings.voiceURI)
                  ? "Remove star from selected voice"
                  : "Star selected voice"
                : "Select a voice to star it"
            }
            aria-label={
              voiceSettings.voiceURI && favorites.has(voiceSettings.voiceURI)
                ? "Unstar selected voice"
                : "Star selected voice"
            }
            aria-pressed={
              Boolean(voiceSettings.voiceURI) &&
              favorites.has(voiceSettings.voiceURI ?? "")
            }
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              voiceSettings.voiceURI &&
              favorites.has(voiceSettings.voiceURI)
                ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                : "border-[#ece2d0] bg-white text-[#5a4630] hover:bg-amber-50"
            }`}
          >
            <Star
              className="h-3.5 w-3.5"
              fill={
                voiceSettings.voiceURI &&
                favorites.has(voiceSettings.voiceURI)
                  ? "currentColor"
                  : "none"
              }
            />
            {voiceSettings.voiceURI &&
            favorites.has(voiceSettings.voiceURI)
              ? "Starred"
              : "Star"}
          </button>
        </div>

        {voices.length === 0 && (
          <p className="mt-2 text-xs text-[#8a7960]">
            No browser voices are available yet. The browser default will be
            used; voices may finish loading shortly.
          </p>
        )}
        {selectedMissing && (
          <p className="mt-2 text-xs text-amber-800">
            The selected voice is not available in this browser. Playback will
            fall back to a starred or default voice.
          </p>
        )}

        {voiceSettings.favoriteVoiceURIs.length > 0 && (
          <div className="mt-4 border-t border-[#ece2d0] pt-4">
            <p className="text-xs font-medium text-[#5a4630]">
              Starred voices
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {voiceSettings.favoriteVoiceURIs.map((uri) => {
                const voice = voices.find((item) => item.voiceURI === uri);
                return (
                  <button
                    key={uri}
                    type="button"
                    onClick={() => removeFavorite(uri)}
                    title="Unstar this voice"
                    className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] text-amber-800 hover:bg-amber-100"
                  >
                    <Star className="h-3 w-3" fill="currentColor" />
                    {voice?.name ?? uri}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-[#8a7960]">
              Starred voices are listed first and used as fallbacks when the
              selected voice is unavailable. Click a star to remove it.
            </p>
          </div>
        )}
      </section>

      <section className="bt-card p-6">
        <div className="flex items-center gap-2 text-sm font-medium text-[#5a4630]">
          <Gauge className="h-4 w-4" />
          Speech tuning
        </div>
        <p className="mt-1 text-xs text-[#8a7960]">
          Speed controls how fast the voice speaks. Tone adjusts pitch: lower
          sounds deeper, higher sounds brighter.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <label className="flex flex-col gap-2">
            <span className="flex items-center justify-between text-xs font-medium text-[#5a4630]">
              <span>Speed (rate)</span>
              <span className="tabular-nums text-[#7a6547]">
                {rateDraft.toFixed(2)}x
              </span>
            </span>
            <input
              type="range"
              min={BT_VOICE_RATE_MIN}
              max={BT_VOICE_RATE_MAX}
              step={0.05}
              value={rateDraft}
              onChange={(event) => {
                const value = Number(event.target.value);
                setRateDraft(value);
                schedulePatch({ rate: value });
              }}
              className="w-full accent-amber-500"
            />
            <span className="flex justify-between text-[10px] text-[#8a7960]">
              <span>{BT_VOICE_RATE_MIN}x</span>
              <span>{BT_VOICE_RATE_MAX}x</span>
            </span>
          </label>

          <label className="flex flex-col gap-2">
            <span className="flex items-center justify-between text-xs font-medium text-[#5a4630]">
              <span>Tone (pitch)</span>
              <span className="tabular-nums text-[#7a6547]">
                {pitchDraft.toFixed(2)}
              </span>
            </span>
            <input
              type="range"
              min={BT_VOICE_PITCH_MIN}
              max={BT_VOICE_PITCH_MAX}
              step={0.05}
              value={pitchDraft}
              onChange={(event) => {
                const value = Number(event.target.value);
                setPitchDraft(value);
                schedulePatch({ pitch: value });
              }}
              className="w-full accent-amber-500"
            />
            <span className="flex justify-between text-[10px] text-[#8a7960]">
              <span>{BT_VOICE_PITCH_MIN}</span>
              <span>{BT_VOICE_PITCH_MAX}</span>
            </span>
          </label>
        </div>
      </section>

      <section className="bt-card p-6">
        <h2 className="text-sm font-semibold text-[#2a2118]">Preview</h2>
        <p className="mt-1 text-xs text-[#8a7960]">
          Type a sentence and play it with the current voice, speed, and tone.
        </p>
        <div className="mt-3 flex flex-col gap-3">
          <input
            type="text"
            value={sampleText}
            onChange={(event) => {
              setSampleText(event.target.value);
              stopPreview();
            }}
            maxLength={240}
            aria-label="Sample sentence"
            placeholder="Type a sentence to preview"
            className="bt-focus w-full rounded-lg border border-[#ece2d0] bg-white px-3 py-2 text-sm text-[#2a2118]"
          />
          <div className="flex flex-wrap items-center gap-3">
            <BTReadAloudButton
              id={PREVIEW_ID}
              text={sampleText}
              label="Play preview"
              showStop
              settingsOverride={previewSettings}
            />
            {saved && (
              <span className="flex items-center gap-1 text-xs text-green-600">
                <CheckCircle2 className="h-3.5 w-3.5" /> Saved
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="rounded-2xl bg-amber-50 p-4 text-sm text-[#7a6547]">
        Voices are provided by your browser and operating system; availability
        varies by device. Bunny Tools stores only the selected voice identifier,
        speed, pitch, and starred voices in local IndexedDB.
      </div>
    </div>
  );
}

export default BTVoiceSettingsComponent;
