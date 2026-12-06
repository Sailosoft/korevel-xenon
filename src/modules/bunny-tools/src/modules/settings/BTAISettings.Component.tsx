"use client";

// BTAISettings.Component.tsx — universal provider/model + temperature UI.
// Reuses HelixAIProviderSelector so every Bunny Tools tool shares one config.

import { useState } from "react";
import { HelixAIProviderSelector } from "@/src/modules/helix";
import { CheckCircle2, Settings2, Thermometer } from "lucide-react";
import { BT_AI_SETTINGS_KEY } from "./BTAISettings.Types";
import { useBTAISettings } from "./BTAISettings.Context";
import { btDB } from "../../BTDatabase";

export function BTAISettingsComponent() {
  const { aiConfig, setTemperature } = useBTAISettings();
  const [temperatureDraft, setTemperatureDraft] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const temperatureInput =
    temperatureDraft ?? aiConfig.temperature?.toString() ?? "";

  const flashSaved = () => {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  const applyTemperature = async () => {
    const parsed = temperatureInput.trim() === "" ? undefined : Number(temperatureInput);
    if (parsed !== undefined && Number.isNaN(parsed)) return;
    await setTemperature(parsed);
    flashSaved();
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header>
        <div className="flex items-center gap-2 text-[#92400e]">
          <Settings2 className="h-5 w-5" />
          <h1 className="text-xl font-bold text-[#2a2118]">AI Settings</h1>
        </div>
        <p className="mt-2 text-sm text-[#8a7960]">
          Choose the global Helix provider and model used by every Bunny Tools
          generation. Individual agents may override these values.
        </p>
      </header>

      <section className="bt-card p-6">
        <h2 className="mb-4 text-sm font-semibold text-[#2a2118]">
          Global Provider
        </h2>
        <HelixAIProviderSelector
          table={btDB.aiSettings}
          settingsKey={BT_AI_SETTINGS_KEY}
        />

        <div className="mt-6 border-t border-[#ece2d0] pt-4">
          <div className="flex items-center gap-2 text-sm font-medium text-[#5a4630]">
            <Thermometer className="h-4 w-4" />
            Default temperature (optional)
          </div>
          <p className="mt-1 text-xs text-[#8a7960]">
            Leave blank to use each provider&apos;s default. OpenAI reasoning
            models ignore this value.
          </p>
          <div className="mt-3 flex items-center gap-3">
            <input
              type="number"
              min={0}
              max={2}
              step={0.05}
              value={temperatureInput}
              onChange={(event) => setTemperatureDraft(event.target.value)}
              placeholder="Provider default"
              className="bt-focus w-36 rounded-lg border border-[#ece2d0] bg-white px-3 py-2 text-sm text-[#2a2118]"
            />
            <button
              type="button"
              onClick={applyTemperature}
              className="rounded-lg bg-amber-500 px-3 py-2 text-sm font-medium text-[#2a2118] transition-colors hover:bg-amber-400"
            >
              Apply
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3 border-t border-[#ece2d0] pt-4">
          <span className="text-xs text-[#8a7960]">
            Current: <strong>{aiConfig.provider}</strong> / {aiConfig.model}
            {aiConfig.temperature !== undefined
              ? ` · temp ${aiConfig.temperature}`
              : ""}
          </span>
          {saved && (
            <span className="flex items-center gap-1 text-xs text-green-600">
              <CheckCircle2 className="h-3.5 w-3.5" /> Saved
            </span>
          )}
        </div>
      </section>

      <div className="rounded-2xl bg-amber-50 p-4 text-sm text-[#7a6547]">
        Settings are stored locally in IndexedDB. Providers read their API keys
        from server-side environment variables; the browser only sends the
        provider and model identifiers.
      </div>
    </div>
  );
}

export default BTAISettingsComponent;
