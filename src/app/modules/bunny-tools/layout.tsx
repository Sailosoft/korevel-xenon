"use client";

// Bunny Tools layout — module styles, universal AI settings provider, and the
// dedicated BTShell (honey/amber + charcoal).

import "@/src/modules/bunny-tools/BTStyle.css";
import BTShell from "@/src/modules/bunny-tools/src/modules/shell/BTShell";
import { BT_SHELL_CONFIG } from "@/src/modules/bunny-tools/src/modules/shell/BTShell.config";
import { BTAISettingsProvider } from "@/src/modules/bunny-tools/src/modules/settings/BTAISettings.Context";
import { BTVoiceSettingsProvider } from "@/src/modules/bunny-tools/src/modules/voice/BTVoiceSettings.Context";

export default function BunnyToolsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <BTAISettingsProvider>
      <BTVoiceSettingsProvider>
        <BTShell config={BT_SHELL_CONFIG}>{children}</BTShell>
      </BTVoiceSettingsProvider>
    </BTAISettingsProvider>
  );
}
