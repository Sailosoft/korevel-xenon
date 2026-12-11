"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  BookMarked,
  ChevronDown,
  Download,
  Loader2,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { btDataDB } from "../../BTDataDatabase";
import type { BTSavedContentType, BTSavedRun } from "../../types/BTTypes";
import { btErrorMessage } from "../../btFunctions";
import {
  btDownloadText,
  btExportFilename,
  btExportFormat,
} from "../../btFunctions.export";
import { btGetTool } from "../catalog/BTCatalog.tools";
import {
  btDeleteSavedRun,
  btSetRunStarred,
} from "../library/BTLibrary.Repository";
import { useBTSavedOutput } from "./BTSavedOutput.Context";

type BTSavedSort = "newest" | "oldest" | "title";

const BT_SORT_LABELS: Record<BTSavedSort, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  title: "Title A–Z",
};

export function BTSavedOutputsModal() {
  const saved = useBTSavedOutput();
  const toolId = saved?.toolId ?? "";
  const searchRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | BTSavedContentType>("all");
  const [starredOnly, setStarredOnly] = useState(false);
  const [sort, setSort] = useState<BTSavedSort>("newest");
  const [error, setError] = useState<string | null>(null);

  const runs = useLiveQuery<BTSavedRun[]>(
    () =>
      toolId
        ? btDataDB.savedRuns.where("toolId").equals(toolId).toArray()
        : Promise.resolve<BTSavedRun[]>([]),
    [toolId],
  );

  const contentTypes = useMemo(() => {
    const types = new Set<BTSavedContentType>();
    for (const run of runs ?? []) types.add(run.contentType);
    return [...types].sort();
  }, [runs]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const matches = (runs ?? []).filter((run) => {
      const matchesTerm =
        term.length === 0 || run.title.toLowerCase().includes(term);
      const matchesType =
        typeFilter === "all" || run.contentType === typeFilter;
      const matchesStar = !starredOnly || run.starred === 1;
      return matchesTerm && matchesType && matchesStar;
    });

    return matches.sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      const delta = a.createdAt.localeCompare(b.createdAt);
      return sort === "oldest" ? delta : -delta;
    });
  }, [runs, query, typeFilter, starredOnly, sort]);

  const total = runs?.length ?? 0;
  const hasFilters =
    query.trim().length > 0 ||
    typeFilter !== "all" ||
    starredOnly ||
    sort !== "newest";

  const close = useCallback(() => {
    setOpen(false);
  }, []);

  const clearFilters = () => {
    setQuery("");
    setTypeFilter("all");
    setStarredOnly(false);
    setSort("newest");
  };

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (!saved) return null;

  const toolName = btGetTool(toolId)?.shortName ?? toolId;

  const selectRun = (run: BTSavedRun) => {
    saved.selectRun(run);
    setOpen(false);
  };

  const toggleStar = async (run: BTSavedRun) => {
    try {
      await btSetRunStarred(run.id, run.starred !== 1);
    } catch (starError) {
      setError(btErrorMessage(starError));
    }
  };

  const exportRun = (run: BTSavedRun) => {
    const { mime } = btExportFormat(run.contentType);
    btDownloadText(
      btExportFilename(run.title, run.contentType),
      typeof run.output === "string"
        ? run.output
        : JSON.stringify(run.output, null, 2),
      mime,
    );
  };

  const removeRun = async (run: BTSavedRun) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete "${run.title}"?`)
    ) {
      return;
    }
    try {
      await btDeleteSavedRun(run.id);
      if (saved.selectedRun?.id === run.id) saved.clearRun();
    } catch (deleteError) {
      setError(btErrorMessage(deleteError));
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        aria-haspopup="dialog"
        className="flex items-center gap-2 text-xs font-medium text-[#5a4630]"
      >
        <BookMarked className="h-4 w-4 text-amber-600" />
        Saved ({runs === undefined ? "…" : total})
        <ChevronDown className="h-3 w-3" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex bg-black/50 p-0 sm:p-4"
          onClick={close}
        >
          <div
            className="flex h-full w-full flex-col overflow-hidden rounded-none border border-[#ece2d0] bg-white shadow-xl sm:h-[94vh] sm:max-w-[1200px] sm:rounded-2xl sm:m-auto"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`Saved outputs for ${toolName}`}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#ece2d0] px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <BookMarked className="h-4 w-4 flex-shrink-0 text-amber-600" />
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-[#2a2118]">
                    Saved outputs
                  </h2>
                  <p className="truncate text-[11px] text-[#8a7960]">
                    {toolName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={close}
                className="rounded-lg p-2 text-[#7a6547] hover:bg-[#f1e8d8]"
                aria-label="Close saved outputs"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-b border-[#ece2d0] bg-[#fbf7ef] px-4 py-3">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b9a88c]" />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search saved outputs…"
                  className="bt-focus w-full rounded-xl border border-[#ece2d0] bg-white py-2 pl-9 pr-3 text-sm text-[#2a2118]"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(event) =>
                  setTypeFilter(event.target.value as "all" | BTSavedContentType)
                }
                className="bt-focus rounded-xl border border-[#ece2d0] bg-white px-3 py-2 text-sm text-[#2a2118]"
              >
                <option value="all">All types</option>
                {contentTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as BTSavedSort)}
                className="bt-focus rounded-xl border border-[#ece2d0] bg-white px-3 py-2 text-sm text-[#2a2118]"
              >
                {(Object.keys(BT_SORT_LABELS) as BTSavedSort[]).map((value) => (
                  <option key={value} value={value}>
                    {BT_SORT_LABELS[value]}
                  </option>
                ))}
              </select>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#5a4630]">
                <input
                  type="checkbox"
                  checked={starredOnly}
                  onChange={(event) => setStarredOnly(event.target.checked)}
                  className="accent-amber-500"
                />
                Starred only
              </label>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
                >
                  Clear filters
                </button>
              )}
              <span className="ml-auto text-xs text-[#8a7960]">
                {runs === undefined ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  `${filtered.length} of ${total}`
                )}
              </span>
            </div>

            {error && (
              <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div className="bt-scroll flex-1 overflow-auto">
              {runs === undefined ? (
                <div className="flex h-48 items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-amber-500" />
                </div>
              ) : total === 0 ? (
                <div className="flex h-48 flex-col items-center justify-center gap-1 text-center">
                  <p className="text-sm font-medium text-[#5a4630]">
                    No saved outputs yet
                  </p>
                  <p className="text-xs text-[#8a7960]">
                    Use “Save to Library” on a result.
                  </p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="flex h-48 flex-col items-center justify-center gap-2 text-center">
                  <p className="text-sm font-medium text-[#5a4630]">
                    No saved outputs match these filters
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-lg border border-[#ece2d0] bg-white px-3 py-1.5 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <table className="min-w-full border-collapse text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-[#fbf7ef] text-[10px] uppercase tracking-wide text-[#8a7960]">
                    <tr className="border-b border-[#ece2d0]">
                      <th className="w-10 px-2 py-2">
                        <span className="sr-only">Starred</span>
                      </th>
                      <th className="px-3 py-2 font-semibold">Title</th>
                      <th className="hidden px-3 py-2 font-semibold sm:table-cell">
                        Type
                      </th>
                      <th className="hidden px-3 py-2 font-semibold md:table-cell">
                        Created
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((run) => {
                      const active = run.id === saved.selectedRun?.id;
                      return (
                        <tr
                          key={run.id}
                          onClick={() => selectRun(run)}
                          className={`cursor-pointer border-b border-[#f1e8d8] transition-colors ${
                            active ? "bg-amber-50" : "hover:bg-amber-50/60"
                          }`}
                        >
                          <td className="px-2 py-2">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                void toggleStar(run);
                              }}
                              className={`rounded-lg p-1.5 ${
                                run.starred === 1
                                  ? "text-amber-500"
                                  : "text-[#b9a88c] hover:text-amber-500"
                              }`}
                              aria-label={
                                run.starred === 1
                                  ? "Remove star"
                                  : "Star saved output"
                              }
                            >
                              <Star
                                className="h-4 w-4"
                                fill={
                                  run.starred === 1 ? "currentColor" : "none"
                                }
                              />
                            </button>
                          </td>
                          <td className="max-w-0 px-3 py-2">
                            <button
                              type="button"
                              onClick={() => selectRun(run)}
                              title={run.title}
                              className="block w-full truncate text-left font-medium text-[#2a2118]"
                            >
                              {run.title || "Untitled"}
                            </button>
                          </td>
                          <td className="hidden px-3 py-2 text-xs text-[#8a7960] sm:table-cell">
                            {run.contentType}
                          </td>
                          <td className="hidden px-3 py-2 text-xs text-[#8a7960] md:table-cell">
                            {new Date(run.createdAt).toLocaleString()}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  exportRun(run);
                                }}
                                className="rounded-lg border border-[#ece2d0] p-1.5 text-[#7a6547] hover:bg-amber-50"
                                title="Export"
                                aria-label={`Export ${run.title}`}
                              >
                                <Download className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  void removeRun(run);
                                }}
                                className="rounded-lg border border-[#ece2d0] p-1.5 text-rose-600 hover:bg-rose-50"
                                title="Delete"
                                aria-label={`Delete ${run.title}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ece2d0] px-4 py-3">
              <span className="text-xs text-[#8a7960]">
                {runs === undefined ? "Loading…" : `${total} saved`}
              </span>
              <div className="flex items-center gap-2">
                <Link
                  href="/modules/bunny-tools/library"
                  onClick={close}
                  className="rounded-lg border border-[#ece2d0] px-3 py-1.5 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
                >
                  Open full Library
                </Link>
                <button
                  type="button"
                  onClick={close}
                  className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-[#2a2118] hover:bg-amber-400"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default BTSavedOutputsModal;
