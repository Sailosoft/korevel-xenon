"use client";

// BTAISettings.Context.tsx — universal provider/model + temperature for every
// Bunny Tools generation. Reads the singleton rows reactively so selections
// made through HelixAIProviderSelector (which writes straight to IndexedDB)
// propagate immediately.

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import type { HelixAIProvider } from "@/src/modules/helix";
import { btDB } from "../../BTDatabase";
import {
  BT_AI_SETTINGS_DEFAULTS,
  BT_AI_SETTINGS_KEY,
  BT_TEMPERATURE_MAX,
  BT_TEMPERATURE_MIN,
  type BTAIOption,
} from "./BTAISettings.Types";

export interface BTAISettingsContextValue {
  aiConfig: BTAIOption;
  loading: boolean;
  saveAISettings: (ai: BTAIOption) => Promise<void>;
  setTemperature: (value: number | undefined) => Promise<void>;
  reload: () => Promise<void>;
}

const BTAISettingsContext = createContext<BTAISettingsContextValue | null>(
  null,
);

export function BTAISettingsProvider({ children }: { children: ReactNode }) {
  const row = useLiveQuery(
    () => btDB.aiSettings.get(BT_AI_SETTINGS_KEY),
    [],
  );
  const advanced = useLiveQuery(
    () => btDB.advancedSettings.get(BT_AI_SETTINGS_KEY),
    [],
  );

  const loading = row === undefined;

  const aiConfig = useMemo<BTAIOption>(() => {
    const base = row
      ? { provider: row.provider, model: row.model }
      : BT_AI_SETTINGS_DEFAULTS;
    return {
      provider: base.provider,
      model: base.model,
      temperature: advanced?.temperature,
    };
  }, [row, advanced?.temperature]);

  const saveAISettings = useCallback(async (ai: BTAIOption) => {
    await btDB.aiSettings.put({
      key: BT_AI_SETTINGS_KEY,
      provider: ai.provider as HelixAIProvider,
      model: ai.model,
    });
    if (ai.temperature !== undefined) {
      await btDB.advancedSettings.put({
        key: BT_AI_SETTINGS_KEY,
        temperature: ai.temperature,
        updatedAt: new Date().toISOString(),
      });
    }
  }, []);

  const setTemperature = useCallback(async (value: number | undefined) => {
    if (value === undefined || Number.isNaN(value)) {
      await btDB.advancedSettings.delete(BT_AI_SETTINGS_KEY);
      return;
    }
    const clamped = Math.min(
      BT_TEMPERATURE_MAX,
      Math.max(BT_TEMPERATURE_MIN, value),
    );
    await btDB.advancedSettings.put({
      key: BT_AI_SETTINGS_KEY,
      temperature: clamped,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  const reload = useCallback(() => Promise.resolve(), []);

  return (
    <BTAISettingsContext.Provider
      value={{ aiConfig, loading, saveAISettings, setTemperature, reload }}
    >
      {children}
    </BTAISettingsContext.Provider>
  );
}

export function useBTAISettings(): BTAISettingsContextValue {
  const context = useContext(BTAISettingsContext);
  if (!context) {
    throw new Error("useBTAISettings must be used within BTAISettingsProvider");
  }
  return context;
}
