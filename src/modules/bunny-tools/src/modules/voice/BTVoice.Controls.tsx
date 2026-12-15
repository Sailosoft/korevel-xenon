"use client";

import {
  useEffect,
  useId,
  useSyncExternalStore,
  useState,
} from "react";
import { Pause, Play, Square, Volume2 } from "lucide-react";
import {
  btGetSpeechServerSnapshot,
  btGetSpeechSnapshot,
  btPauseSpeech,
  btResumeSpeech,
  btSpeak,
  btSpeechPlainText,
  btSpeechSupported,
  btStopSpeech,
  btSubscribeSpeech,
} from "./BTVoice.Speech";
import { useBTVoiceSettings } from "./BTVoiceSettings.Context";
import type { BTVoiceSettings } from "./BTVoice.Types";

export interface BTReadAloudButtonProps {
  text: string;
  id?: string;
  label?: string;
  compact?: boolean;
  showStop?: boolean;
  className?: string;
  settingsOverride?: BTVoiceSettings;
}

export function BTReadAloudButton({
  text,
  id,
  label = "Read aloud",
  compact = false,
  showStop = false,
  className = "",
  settingsOverride,
}: BTReadAloudButtonProps) {
  const autoId = useId();
  const speechId = id ?? `bt-read-aloud-${autoId}`;
  const { voiceSettings } = useBTVoiceSettings();
  const speech = useSyncExternalStore(
    btSubscribeSpeech,
    btGetSpeechSnapshot,
    btGetSpeechServerSnapshot,
  );
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSupported(btSpeechSupported());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(
    () => () => {
      btStopSpeech(speechId);
    },
    [speechId],
  );

  const isActive = speech.activeId === speechId;
  const isPlaying = isActive && speech.status === "playing";
  const isPaused = isActive && speech.status === "paused";
  const hasText = btSpeechPlainText(text).trim().length > 0;
  const disabled = !supported || !hasText;

  const actionLabel = isPlaying
    ? "Pause reading"
    : isPaused
      ? "Resume reading"
      : label;
  const title = disabled
    ? !supported
      ? "Text-to-speech is not supported in this browser."
      : "Nothing to read."
    : isActive && speech.unavailableVoiceNotice
      ? `${actionLabel} — ${speech.unavailableVoiceNotice}`
      : actionLabel;

  const handleToggle = () => {
    if (disabled) return;
    if (isPlaying) {
      btPauseSpeech();
      return;
    }
    if (isPaused) {
      btResumeSpeech();
      return;
    }
    btSpeak({
      id: speechId,
      text,
      label,
      settings: settingsOverride ?? voiceSettings,
    });
  };

  const iconClass = compact ? "h-3.5 w-3.5" : "h-3 w-3";
  const sharedClass =
    "inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        title={title}
        aria-label={actionLabel}
        aria-pressed={isPlaying || isPaused}
        className={`${sharedClass} ${
          compact ? "p-1.5" : "px-2.5 py-1.5"
        } ${
          isActive
            ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
            : "border-[#ece2d0] bg-white text-[#5a4630] hover:bg-amber-50"
        }`}
      >
        {isPlaying ? (
          <Pause className={iconClass} />
        ) : isPaused ? (
          <Play className={iconClass} />
        ) : (
          <Volume2 className={iconClass} />
        )}
        {!compact && (
          <span>{isPlaying ? "Pause" : isPaused ? "Resume" : label}</span>
        )}
      </button>
      {showStop && isActive && (
        <button
          type="button"
          onClick={() => btStopSpeech(speechId)}
          title="Stop reading"
          aria-label="Stop reading"
          className={`${sharedClass} border-[#ece2d0] bg-white p-1.5 text-[#5a4630] hover:bg-amber-50`}
        >
          <Square className={iconClass} />
        </button>
      )}
    </span>
  );
}

export default BTReadAloudButton;
