"use client";

import { createContext, useContext } from "react";

export interface BTNewSessionContextValue {
  sessionKey: number;
  startNewSession: () => void;
}

const BTNewSessionContext = createContext<BTNewSessionContextValue | null>(null);

export const BTNewSessionProvider = BTNewSessionContext.Provider;

export function useBTNewSession(): BTNewSessionContextValue | null {
  return useContext(BTNewSessionContext);
}
