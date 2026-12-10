"use client";

// BTFavorites.ts — reactive favorites (starred tools) backed by the
// `uiPreferences` singleton row. Kept out of `advancedSettings` because
// `setTemperature` replaces that whole row.

import { useCallback } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { btDB } from "../../BTDatabase";
import { BT_UI_PREFERENCES_KEY } from "../../types/BTTypes";

const EMPTY_FAVORITES: string[] = [];

export interface BTFavoritesState {
  favoriteIds: string[];
  isFavorite: (id: string) => boolean;
  toggle: (id: string) => Promise<void>;
}

export function useBTFavorites(): BTFavoritesState {
  const row = useLiveQuery(
    () => btDB.uiPreferences.get(BT_UI_PREFERENCES_KEY),
    [],
  );

  const favoriteIds = row?.favoriteToolIds ?? EMPTY_FAVORITES;

  const isFavorite = useCallback(
    (id: string) => favoriteIds.includes(id),
    [favoriteIds],
  );

  const toggle = useCallback(async (id: string) => {
    const existing = await btDB.uiPreferences.get(BT_UI_PREFERENCES_KEY);
    const current = existing?.favoriteToolIds ?? [];
    const next = current.includes(id)
      ? current.filter((value) => value !== id)
      : Array.from(new Set([...current, id]));
    await btDB.uiPreferences.put({
      key: BT_UI_PREFERENCES_KEY,
      favoriteToolIds: next,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  return { favoriteIds, isFavorite, toggle };
}
