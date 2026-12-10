// BTAISettings.Types.ts — universal AI settings for Bunny Tools.
//
// The `aiSettings` row keeps Helix's persisted shape so HelixAIProviderSelector
// works unchanged. Temperature lives in a separate `advancedSettings` row
// because the selector replaces the whole settings row on every change.

import type { HelixAIProvider, HelixAISettings } from "@/src/modules/helix";

export const BT_AI_SETTINGS_KEY = "global";

export type BTAISettingsRow = HelixAISettings;

export interface BTAIOption {
  provider: HelixAIProvider;
  model: string;
  temperature?: number;
}

export const BT_AI_SETTINGS_DEFAULTS: BTAIOption = {
  provider: "default",
  model: process.env.NEXT_PUBLIC_BT_DEFAULT_MODEL || "gemma4:31b-cloud",
};

/** Reasonable range for the optional run default temperature. */
export const BT_TEMPERATURE_MIN = 0;
export const BT_TEMPERATURE_MAX = 2;
