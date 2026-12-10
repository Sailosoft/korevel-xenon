"use client";

// BTSavedOutput.Context.tsx — per-tool selection state for saved outputs.
//
// A tool page mounts `BTSavedOutputProvider` from `BTToolLayout`. The shared
// context bar renders the saved-outputs menu inside that provider, and the
// layout renders the selected run in the Output pane. Kept out of the tool
// components so saved-run access is wired once for every tool.

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { BTSavedRun } from "../../types/BTTypes";

export interface BTSavedOutputContextValue {
  toolId: string;
  selectedRun: BTSavedRun | null;
  selectRun: (run: BTSavedRun) => void;
  clearRun: () => void;
}

const BTSavedOutputContext =
  createContext<BTSavedOutputContextValue | null>(null);

export interface BTSavedOutputProviderProps {
  toolId: string;
  children: ReactNode;
}

export function BTSavedOutputProvider({
  toolId,
  children,
}: BTSavedOutputProviderProps) {
  const [selectedRun, setSelectedRun] = useState<BTSavedRun | null>(null);

  const value = useMemo<BTSavedOutputContextValue>(
    () => ({
      toolId,
      selectedRun,
      selectRun: (run) => setSelectedRun(run),
      clearRun: () => setSelectedRun(null),
    }),
    [toolId, selectedRun],
  );

  return (
    <BTSavedOutputContext.Provider value={value}>
      {children}
    </BTSavedOutputContext.Provider>
  );
}

/** Returns `null` when rendered outside a `BTSavedOutputProvider`. */
export function useBTSavedOutput(): BTSavedOutputContextValue | null {
  return useContext(BTSavedOutputContext);
}
