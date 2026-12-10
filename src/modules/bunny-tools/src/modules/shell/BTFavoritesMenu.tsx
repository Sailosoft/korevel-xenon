"use client";

// BTFavoritesMenu.tsx — header star dropdown listing starred tools.

import Link from "next/link";
import { Star, ChevronDown } from "lucide-react";
import { BT_TOOLS } from "../catalog/BTCatalog.tools";
import { useBTFavorites } from "./BTFavorites";

export function BTFavoritesMenu() {
  const { favoriteIds } = useBTFavorites();
  const favorites = BT_TOOLS.filter((tool) => favoriteIds.includes(tool.id));

  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-xl bg-amber-500/15 px-3 py-2 text-sm font-medium text-[#2a2118] transition-colors hover:bg-amber-500/25">
        <Star className="h-4 w-4" />
        <span className="hidden sm:inline">Favorites</span>
        <ChevronDown className="h-3 w-3" />
      </summary>
      <div className="absolute right-0 top-full z-30 mt-2 w-64 rounded-xl border border-[#ece2d0] bg-white p-2 shadow-lg">
        {favorites.length === 0 ? (
          <p className="p-2 text-xs text-[#8a7960]">
            No favorites yet — star tools in the catalog.
          </p>
        ) : (
          <div className="flex flex-col gap-0.5">
            {favorites.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.id}
                  href={tool.route}
                  className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-[#5a4630] hover:bg-amber-50"
                >
                  <Icon className="h-4 w-4 flex-shrink-0 text-amber-600" />
                  <span className="flex-1 truncate">{tool.shortName}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </details>
  );
}

export default BTFavoritesMenu;
