"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { btDB } from "../../BTDatabase";
import {
  BT_VOICE_SETTINGS_KEY,
  btNormalizeVoiceSettings,
  type BTVoiceSettings,
  type BTVoiceSettingsPatch,
} from "./BTVoice.Types";

export interface BTVoiceSettingsContextValue {
  voiceSettings: BTVoiceSettings;
  loading: boolean;
  updateVoiceSettings: (patch: BTVoiceSettingsPatch) => Promise<void>;
  resetVoiceSettings: () => Promise<void>;
}

const BTVoiceSettingsContext =
  createContext<BTVoiceSettingsContextValue | null>(null);

export function BTVoiceSettingsProvider({ children }: { children: ReactNode }) {
  const row = useLiveQuery(
    () => btDB.voiceSettings.get(BT_VOICE_SETTINGS_KEY),
    [],
  );

  const loading = row === undefined;
  const voiceSettings = useMemo(
    () => btNormalizeVoiceSettings(row),
    [row],
  );

  const updateVoiceSettings = useCallback(
    async (patch: BTVoiceSettingsPatch) => {
      const current = await btDB.voiceSettings.get(BT_VOICE_SETTINGS_KEY);
      const next = btNormalizeVoiceSettings({
        ...current,
        ...patch,
        key: BT_VOICE_SETTINGS_KEY,
        updatedAt: new Date().toISOString(),
      });
      await btDB.voiceSettings.put(next);
    },
    [],
  );

  const resetVoiceSettings = useCallback(async () => {
    await btDB.voiceSettings.delete(BT_VOICE_SETTINGS_KEY);
  }, []);

  const value = useMemo<BTVoiceSettingsContextValue>(
    () => ({
      voiceSettings,
      loading,
      updateVoiceSettings,
      resetVoiceSettings,
    }),
    [voiceSettings, loading, updateVoiceSettings, resetVoiceSettings],
  );

  return (
    <BTVoiceSettingsContext.Provider value={value}>
      {children}
    </BTVoiceSettingsContext.Provider>
  );
}

export function useBTVoiceSettings(): BTVoiceSettingsContextValue {
  const context = useContext(BTVoiceSettingsContext);
  if (!context) {
    throw new Error(
      "useBTVoiceSettings must be used within BTVoiceSettingsProvider",
    );
  }
  return context;
}
