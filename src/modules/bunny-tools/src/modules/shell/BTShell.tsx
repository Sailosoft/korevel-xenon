"use client";

// BTShell.tsx — the Bunny Tools app shell (sidebar + header + scrollable main).
//
// Deliberately independent from BDShell (bunny-dev) and BSStudioShell
// (bunny-studio) so the modules stay decoupled.
//
// The sidebar open/closed state persists in localStorage. On first visit it is
// open on desktop and closed on mobile; browser APIs are only read after mount
// so SSR stays stable.

import { useCallback, useEffect, useState, type ReactNode } from "react";
import BTShellSidebar from "./BTShell.sidebar";
import BTShellHeader from "./BTShell.header";
import { BT_SHELL_THEME, type BTShellConfig } from "./BTShell.config";
import { BTNewSessionProvider } from "../shared/BTNewSession.Context";

/** Distinct from the sidebar's collapsed-section key so they never collide. */
const BT_SIDEBAR_OPEN_KEY = "bt-shell-sidebar-open";
const BT_MOBILE_QUERY = "(max-width: 767px)";

export interface BTShellProps {
  config: BTShellConfig;
  children: ReactNode;
}

export function BTShell({ config, children }: BTShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sessionKey, setSessionKey] = useState(0);
  const theme = { ...BT_SHELL_THEME, ...config.theme };

  useEffect(() => {
    // Defer the browser-only read so SSR stays stable and the effect body does
    // not synchronously set state during the initial commit.
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(BT_SIDEBAR_OPEN_KEY);
        if (raw === "1") {
          setSidebarOpen(true);
          return;
        }
        if (raw === "0") {
          setSidebarOpen(false);
          return;
        }
      } catch {
        // Storage may be unavailable; fall through to the viewport default.
      }
      setSidebarOpen(window.matchMedia("(min-width: 768px)").matches);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const persistOpen = useCallback((open: boolean) => {
    try {
      window.localStorage.setItem(BT_SIDEBAR_OPEN_KEY, open ? "1" : "0");
    } catch {
      // Ignore storage failures.
    }
  }, []);

  const closeSidebar = useCallback(() => {
    setSidebarOpen(false);
    persistOpen(false);
  }, [persistOpen]);

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((previous) => {
      const next = !previous;
      persistOpen(next);
      return next;
    });
  }, [persistOpen]);

  // Nav clicks should only close the drawer on mobile; desktop keeps it open.
  const handleNavigate = useCallback(() => {
    if (window.matchMedia(BT_MOBILE_QUERY).matches) setSidebarOpen(false);
  }, []);

  const startNewSession = useCallback(() => {
    setSessionKey((previous) => previous + 1);
  }, []);

  return (
    <BTNewSessionProvider value={{ sessionKey, startNewSession }}>
      <div className={`flex h-screen overflow-hidden ${theme.bgWindow}`}>
        <div
          className={`fixed inset-0 z-20 bg-black/40 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
            sidebarOpen ? "visible opacity-100" : "invisible opacity-0"
          }`}
          onClick={closeSidebar}
          aria-hidden
        />

        <BTShellSidebar
          theme={theme}
          brand={config.brand}
          sections={config.sections}
          isOpen={sidebarOpen}
          onClose={closeSidebar}
          onNavigate={handleNavigate}
          profile={config.profile}
          storageKey={config.storageKey}
        />

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <BTShellHeader
            theme={theme}
            title={config.title}
            onToggleSidebar={toggleSidebar}
          />
          <main
            className={`bt-scroll min-w-0 flex-1 overflow-y-auto p-3 md:p-6 ${theme.bgWindow}`}
          >
            <div key={sessionKey} className="contents">
              {children}
            </div>
          </main>
        </div>
      </div>
    </BTNewSessionProvider>
  );
}

export default BTShell;
