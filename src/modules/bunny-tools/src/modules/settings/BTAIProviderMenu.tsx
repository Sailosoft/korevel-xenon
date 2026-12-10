"use client";

// BTAIProviderMenu.tsx — compact header provider/model selector.
//
// Writes through `saveAISettings` (which preserves temperature handling) rather
// than writing `aiSettings` directly, so this stays in sync with AI Settings and
// HelixAIProviderSelector.

import {
  HELIX_AI_MODELS,
  HELIX_PROVIDER_LABELS,
  type HelixAIProvider,
} from "@/src/modules/helix";
import { useBTAISettings } from "../settings/BTAISettings.Context";

const PROVIDERS = Object.keys(HELIX_PROVIDER_LABELS) as HelixAIProvider[];

const selectClass =
  "rounded-lg border border-amber-700/20 bg-white/60 px-2 py-1 text-xs font-medium text-[#4a3720] outline-none focus:border-amber-600";

export function BTAIProviderMenu() {
  const { aiConfig, saveAISettings } = useBTAISettings();
  const provider = aiConfig.provider;
  const models = HELIX_AI_MODELS[provider] ?? [];

  const handleProvider = async (next: string) => {
    const nextProvider = next as HelixAIProvider;
    const nextModels = HELIX_AI_MODELS[nextProvider] ?? [];
    await saveAISettings({
      provider: nextProvider,
      model: nextModels[0] ?? aiConfig.model,
      temperature: aiConfig.temperature,
    });
  };

  const handleModel = async (nextModel: string) => {
    await saveAISettings({
      provider,
      model: nextModel,
      temperature: aiConfig.temperature,
    });
  };

  return (
    <div className="flex items-center gap-1.5">
      <select
        value={provider}
        onChange={(event) => void handleProvider(event.target.value)}
        className={`${selectClass} max-w-[150px]`}
        title="AI provider"
        aria-label="AI provider"
      >
        {PROVIDERS.map((value) => (
          <option key={value} value={value}>
            {HELIX_PROVIDER_LABELS[value]}
          </option>
        ))}
      </select>
      <select
        value={aiConfig.model}
        onChange={(event) => void handleModel(event.target.value)}
        className={`${selectClass} max-w-[170px]`}
        title="AI model"
        aria-label="AI model"
      >
        {models.length === 0 && <option value={aiConfig.model}>{aiConfig.model}</option>}
        {models.map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    </div>
  );
}

export default BTAIProviderMenu;
