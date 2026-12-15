export const BT_VOICE_SETTINGS_KEY = "global";

export const BT_VOICE_RATE_MIN = 0.5;
export const BT_VOICE_RATE_MAX = 2;
export const BT_VOICE_PITCH_MIN = 0;
export const BT_VOICE_PITCH_MAX = 2;

export interface BTVoiceSettings {
  key: string;
  voiceURI?: string;
  rate: number;
  pitch: number;
  favoriteVoiceURIs: string[];
  updatedAt: string;
}

export interface BTVoiceSettingsDefaults {
  voiceURI?: string;
  rate: number;
  pitch: number;
  favoriteVoiceURIs: string[];
}

export const BT_VOICE_SETTINGS_DEFAULTS: BTVoiceSettingsDefaults = {
  voiceURI: undefined,
  rate: 1,
  pitch: 1,
  favoriteVoiceURIs: [],
};

export type BTVoiceSettingsPatch = Partial<
  Pick<BTVoiceSettings, "voiceURI" | "rate" | "pitch" | "favoriteVoiceURIs">
>;

export function btClampVoiceNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function btNormalizeVoiceFavorites(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

export function btNormalizeVoiceSettings(
  row?: Partial<BTVoiceSettings> | null,
): BTVoiceSettings {
  const voiceURI =
    typeof row?.voiceURI === "string" && row.voiceURI.trim()
      ? row.voiceURI.trim()
      : undefined;
  return {
    key: BT_VOICE_SETTINGS_KEY,
    voiceURI,
    rate: btClampVoiceNumber(
      row?.rate,
      BT_VOICE_RATE_MIN,
      BT_VOICE_RATE_MAX,
      BT_VOICE_SETTINGS_DEFAULTS.rate,
    ),
    pitch: btClampVoiceNumber(
      row?.pitch,
      BT_VOICE_PITCH_MIN,
      BT_VOICE_PITCH_MAX,
      BT_VOICE_SETTINGS_DEFAULTS.pitch,
    ),
    favoriteVoiceURIs: btNormalizeVoiceFavorites(row?.favoriteVoiceURIs),
    updatedAt:
      typeof row?.updatedAt === "string" && row.updatedAt
        ? row.updatedAt
        : new Date(0).toISOString(),
  };
}
