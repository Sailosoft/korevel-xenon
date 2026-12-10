"use client";

// BTCatalog.Component.tsx — internal Bunny Tools catalog with search, category
// filters, and a card per tool.

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookMarked, Search, Star } from "lucide-react";
import {
  BT_TOOLS,
  BT_TOOL_CATEGORY_LABELS,
  BT_TOOL_CATEGORY_ORDER,
} from "./BTCatalog.tools";
import { useBTFavorites } from "../shell/BTFavorites";

export function BTCatalogComponent() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const { isFavorite, toggle } = useBTFavorites();

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return BT_TOOLS.filter((tool) => {
      const matchesCategory = category === "all" || tool.category === category;
      const matchesQuery =
        term.length === 0 ||
        tool.shortName.toLowerCase().includes(term) ||
        tool.description.toLowerCase().includes(term);
      return matchesCategory && matchesQuery;
    });
  }, [query, category]);

  return (
    <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#2a2118]">Bunny Tools</h1>
          <p className="mt-1 max-w-2xl text-sm text-[#8a7960]">
            AI-assisted generators for writing, analysis, engineering, planning,
            and creative work. Every result can be reviewed, exported, and saved.
          </p>
        </div>
        <Link
          href="/modules/bunny-tools/library"
          className="flex items-center gap-2 rounded-xl bg-amber-500/15 px-4 py-2 text-sm font-medium text-[#5a4630] transition-colors hover:bg-amber-500/25"
        >
          <BookMarked className="h-4 w-4" />
          Saved outputs
        </Link>
      </header>

      <div className="flex flex-col gap-3 rounded-2xl border border-[#ece2d0] bg-white p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b9a88c]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tools…"
            className="bt-focus w-full rounded-xl border border-[#ece2d0] bg-[#fbf7ef] py-2.5 pl-9 pr-3 text-sm text-[#2a2118]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(["all", ...BT_TOOL_CATEGORY_ORDER] as const).map((value) => {
            const active = category === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setCategory(value)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-amber-500 text-[#2a2118]"
                    : "bg-amber-500/10 text-[#7a6547] hover:bg-amber-500/20"
                }`}
              >
                {value === "all" ? "All tools" : BT_TOOL_CATEGORY_LABELS[value]}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ece2d0] bg-white p-12 text-center">
          <p className="text-sm font-medium text-[#5a4630]">No tools found</p>
          <p className="mt-1 text-xs text-[#8a7960]">
            Try a different search or category.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
            className="mt-4 rounded-lg bg-amber-500 px-3 py-2 text-xs font-medium text-[#2a2118] hover:bg-amber-400"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((tool) => {
            const Icon = tool.icon;
            const favorite = isFavorite(tool.id);
            return (
              <Link
                key={tool.id}
                href={tool.route}
                className="bt-tool-card bt-card group relative flex flex-col p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${tool.accent} text-[#2a2118]`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                      {tool.mode.replace("-", " ")}
                    </span>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        void toggle(tool.id);
                      }}
                      className="rounded-full p-1.5 text-[#b9a88c] transition-colors hover:bg-amber-50"
                      aria-label={
                        favorite ? "Remove from favorites" : "Add to favorites"
                      }
                      aria-pressed={favorite}
                    >
                      <Star
                        className={`h-4 w-4 ${
                          favorite ? "fill-amber-500 text-amber-500" : ""
                        }`}
                      />
                    </button>
                  </div>
                </div>
                <h2 className="mt-4 text-lg font-semibold text-[#2a2118]">
                  {tool.shortName}
                </h2>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-[#8a7960]">
                  {tool.description}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  {tool.supportsAgent && <Badge label="Agent" />}
                  {tool.supportsSkills && <Badge label="Skills" />}
                  {tool.supportsVariables && <Badge label="Variables" />}
                  {tool.supportsChat && <Badge label="Chat" />}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#f1e8d8] pt-3 text-xs font-medium text-amber-700">
                  <span>{BT_TOOL_CATEGORY_LABELS[tool.category]}</span>
                  <span className="flex items-center gap-1 transition-transform group-hover:translate-x-0.5">
                    Open <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Badge({ label }: { label: string }) {
  return (
    <span className="rounded-md bg-[#f1e8d8] px-1.5 py-0.5 text-[10px] font-medium text-[#7a6547]">
      {label}
    </span>
  );
}

export default BTCatalogComponent;
