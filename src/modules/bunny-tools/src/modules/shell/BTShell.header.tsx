"use client";

// BTShell.header.tsx — sticky honey/amber header with sidebar toggle, a brand
// that links back to all bunny tools, the provider/model dropdown, favorites,
// and a link to the global catalog.

import Link from "next/link";
import { Menu, Sparkles, LayoutGrid } from "lucide-react";
import type { BTShellTheme } from "./BTShell.config";
import BTAIProviderMenu from "../settings/BTAIProviderMenu";
import BTFavoritesMenu from "./BTFavoritesMenu";
import { useBTAISettings } from "../settings/BTAISettings.Context";

export interface BTShellHeaderProps {
  theme: BTShellTheme;
  title: string;
  onToggleSidebar: () => void;
}

export function BTShellHeader({
  theme,
  title,
  onToggleSidebar,
}: BTShellHeaderProps) {
  const { aiConfig } = useBTAISettings();

  return (
    <header
      className={`${theme.headerSurface} sticky top-0 z-10 flex h-16 flex-shrink-0 items-center justify-between gap-3 px-4 md:px-8`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className={`rounded-xl p-2 ${theme.headerBtn}`}
          aria-label="Toggle sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link
          href="/modules/bunny-tools"
          className="flex min-w-0 items-center gap-2.5"
          title="All bunny tools"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/25 ring-1 ring-white/40">
            <Sparkles className="h-5 w-5 text-[#2a2118]" />
          </div>
          <span className="truncate text-lg font-bold tracking-wide text-[#2a2118]">
            {title}
          </span>
        </Link>
      </div>

      <div className="flex items-center gap-2">
        <div className="hidden md:block">
          <BTAIProviderMenu />
        </div>
        <span
          className="max-w-[120px] truncate rounded-full bg-white/25 px-2.5 py-1 text-[11px] font-medium text-[#4a3720] md:hidden"
          title={`${aiConfig.provider} / ${aiConfig.model}`}
        >
          {aiConfig.provider}
        </span>
        <BTFavoritesMenu />
        <Link
          href="/"
          className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium ${theme.headerBtn}`}
          title="Back to catalog"
        >
          <LayoutGrid className="h-4 w-4" />
          <span className="hidden sm:inline">Catalog</span>
        </Link>
      </div>
    </header>
  );
}

export default BTShellHeader;
