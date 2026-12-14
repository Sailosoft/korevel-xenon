"use client";

// BTLibrary.Component.tsx — saved outputs browser: filter by tool, search,
// star, open a detail view, export, and delete.

import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  BookMarked,
  Download,
  Search,
  Star,
  Trash2,
  X,
  Loader2,
} from "lucide-react";
import { btDataDB } from "../../BTDataDatabase";
import type { BTSavedRun } from "../../types/BTTypes";
import { BT_TOOLS, btGetTool } from "../catalog/BTCatalog.tools";
import {
  btDeleteSavedRun,
  btSetRunStarred,
} from "./BTLibrary.Repository";
import {
  btDownloadText,
  btExportFilename,
  btExportFormat,
} from "../../btFunctions.export";
import { btErrorMessage } from "../../btFunctions";
import { BTSavedOutputView } from "../shared/BTSavedOutputView";

export function BTLibraryComponent() {
  const runs = useLiveQuery(
    () => btDataDB.savedRuns.orderBy("createdAt").reverse().toArray(),
    [],
  );
  const [query, setQuery] = useState("");
  const [toolFilter, setToolFilter] = useState("all");
  const [selected, setSelected] = useState<BTSavedRun | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (runs ?? []).filter((run) => {
      const matchesTool = toolFilter === "all" || run.toolId === toolFilter;
      const matchesQuery =
        term.length === 0 ||
        run.title.toLowerCase().includes(term) ||
        (btGetTool(run.toolId)?.shortName.toLowerCase().includes(term) ?? false);
      return matchesTool && matchesQuery;
    });
  }, [runs, query, toolFilter]);

  const toggleStar = async (run: BTSavedRun) => {
    try {
      await btSetRunStarred(run.id, run.starred !== 1);
    } catch (starError) {
      setError(btErrorMessage(starError));
    }
  };

  const remove = async (run: BTSavedRun) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete "${run.title}"?`)) {
      return;
    }
    try {
      await btDeleteSavedRun(run.id);
      if (selected?.id === run.id) setSelected(null);
    } catch (deleteError) {
      setError(btErrorMessage(deleteError));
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

  return (
    <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-5">
      <header>
        <div className="flex items-center gap-2 text-[#92400e]">
          <BookMarked className="h-5 w-5" />
          <h1 className="text-xl font-bold text-[#2a2118]">Saved Outputs</h1>
        </div>
        <p className="mt-1 text-sm text-[#8a7960]">
          Every result you explicitly saved. Saved outputs live in a separate
          database from tool configuration.
        </p>
      </header>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#ece2d0] bg-white p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b9a88c]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search saved outputs…"
            className="bt-focus w-full rounded-xl border border-[#ece2d0] bg-[#fbf7ef] py-2 pl-9 pr-3 text-sm text-[#2a2118]"
          />
        </div>
        <select
          value={toolFilter}
          onChange={(event) => setToolFilter(event.target.value)}
          className="bt-focus rounded-xl border border-[#ece2d0] bg-white px-3 py-2 text-sm text-[#2a2118]"
        >
          <option value="all">All tools</option>
          {BT_TOOLS.map((tool) => (
            <option key={tool.id} value={tool.id}>
              {tool.shortName}
            </option>
          ))}
        </select>
        <span className="text-xs text-[#8a7960]">
          {runs === undefined ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            `${filtered.length} of ${runs.length}`
          )}
        </span>
      </div>

      {runs !== undefined && filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ece2d0] bg-white p-12 text-center">
          <p className="text-sm font-medium text-[#5a4630]">No saved outputs</p>
          <p className="mt-1 text-xs text-[#8a7960]">
            Run a tool and choose “Save to Library”.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((run) => {
            const tool = btGetTool(run.toolId);
            return (
              <div
                key={run.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-[#ece2d0] bg-white px-4 py-3"
              >
                <button
                  type="button"
                  onClick={() => toggleStar(run)}
                  className={`rounded-lg p-1.5 ${
                    run.starred === 1
                      ? "text-amber-500"
                      : "text-[#b9a88c] hover:text-amber-500"
                  }`}
                  aria-label="Star saved output"
                >
                  <Star
                    className="h-4 w-4"
                    fill={run.starred === 1 ? "currentColor" : "none"}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(run)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-sm font-semibold text-[#2a2118]">
                    {run.title}
                  </p>
                  <p className="text-[11px] text-[#8a7960]">
                    {tool?.shortName ?? run.toolId} · {run.contentType} ·{" "}
                    {new Date(run.createdAt).toLocaleString()}
                    {run.provider ? ` · ${run.provider}/${run.model ?? ""}` : ""}
                    {(run.versions?.length ?? 0) > 1
                      ? ` · ${run.versions!.length} versions`
                      : ""}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => exportRun(run)}
                  className="rounded-lg border border-[#ece2d0] p-2 text-[#7a6547] hover:bg-amber-50"
                  title="Export"
                >
                  <Download className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(run)}
                  className="rounded-lg border border-[#ece2d0] p-2 text-rose-600 hover:bg-rose-50"
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bt-card flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#ece2d0] px-4 py-3">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-[#2a2118]">
                  {selected.title}
                </h2>
                <p className="text-[11px] text-[#8a7960]">
                  {btGetTool(selected.toolId)?.shortName ?? selected.toolId} ·{" "}
                  {new Date(selected.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 text-[#7a6547] hover:bg-amber-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="bt-scroll flex-1 overflow-auto p-4">
              <BTSavedOutputView run={selected} />
            </div>
            <div className="flex justify-end gap-2 border-t border-[#ece2d0] px-4 py-3">
              <button
                type="button"
                onClick={() => exportRun(selected)}
                className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-[#2a2118] hover:bg-amber-400"
              >
                <Download className="h-3.5 w-3.5" /> Export
              </button>
              <button
                type="button"
                onClick={() => remove(selected)}
                className="flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BTLibraryComponent;
