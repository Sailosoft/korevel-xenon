"use client";

// BTShell.tsx — the Bunny Tools app shell (sidebar + header + scrollable main).
//
// Deliberately independent from BDShell (bunny-dev) and BSStudioShell
// (bunny-studio) so the modules stay decoupled.

import { useState, type ReactNode } from "react";
import BTShellSidebar from "./BTShell.sidebar";
import BTShellHeader from "./BTShell.header";
import { BT_SHELL_THEME, type BTShellConfig } from "./BTShell.config";

export interface BTShellProps {
  config: BTShellConfig;
  children: ReactNode;
}

export function BTShell({ config, children }: BTShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const theme = { ...BT_SHELL_THEME, ...config.theme };

  return (
    <div className={`flex h-screen overflow-hidden ${theme.bgWindow}`}>
      <div
        className={`fixed inset-0 z-20 bg-black/40 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
          sidebarOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />

      <BTShellSidebar
        theme={theme}
        brand={config.brand}
        sections={config.sections}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        profile={config.profile}
        storageKey={config.storageKey}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <BTShellHeader
          theme={theme}
          title={config.title}
          onToggleSidebar={() => setSidebarOpen((previous) => !previous)}
        />
        <main
          className={`bt-scroll min-w-0 flex-1 overflow-y-auto p-3 md:p-6 ${theme.bgWindow}`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export default BTShell;
