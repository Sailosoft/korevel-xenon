"use client";

// BTSavedOutputsMenu.tsx — per-tool saved-output picker for the context bar.
//
// Reads the tool id from the surrounding `BTSavedOutputProvider` and lists that
// tool's saved runs (newest first) from `BunnyToolsDataDB`. Selecting a run
// renders it in the tool's Output pane via `BTSavedOutputView`.

import { useMemo, useRef } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { BookMarked, ChevronDown, Loader2 } from "lucide-react";
import { btDataDB } from "../../BTDataDatabase";
import type { BTSavedRun } from "../../types/BTTypes";
import { useBTSavedOutput } from "./BTSavedOutput.Context";

export function BTSavedOutputsMenu() {
  const saved = useBTSavedOutput();
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const toolId = saved?.toolId ?? "";

  const runs = useLiveQuery<BTSavedRun[]>(
    () =>
      toolId
        ? btDataDB.savedRuns.where("toolId").equals(toolId).toArray()
        : Promise.resolve<BTSavedRun[]>([]),
    [toolId],
  );

  const sorted = useMemo(
    () =>
      [...(runs ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [runs],
  );

  if (!saved) return null;

  const closeMenu = () => detailsRef.current?.removeAttribute("open");

  return (
    <details ref={detailsRef} className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-medium text-[#5a4630]">
        <BookMarked className="h-4 w-4 text-amber-600" />
        Saved ({runs === undefined ? "…" : sorted.length})
        <ChevronDown className="h-3 w-3" />
      </summary>
      <div className="absolute left-0 top-full z-20 mt-2 max-h-72 w-72 overflow-auto rounded-xl border border-[#ece2d0] bg-white p-2 shadow-lg">
        {runs === undefined ? (
          <div className="flex items-center justify-center p-4">
            <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
          </div>
        ) : sorted.length === 0 ? (
          <p className="p-2 text-xs text-[#8a7960]">
            No saved outputs yet. Use “Save to Library” on a result.
          </p>
        ) : (
          <div className="flex flex-col gap-1">
            {sorted.map((run) => {
              const active = run.id === saved.selectedRun?.id;
              return (
                <button
                  key={run.id}
                  type="button"
                  onClick={() => {
                    saved.selectRun(run);
                    closeMenu();
                  }}
                  className={`flex w-full flex-col gap-0.5 rounded-lg px-2 py-1.5 text-left transition-colors ${
                    active ? "bg-amber-50 ring-1 ring-amber-300" : "hover:bg-amber-50"
                  }`}
                >
                  <span className="truncate text-xs font-medium text-[#2a2118]">
                    {run.title}
                  </span>
                  <span className="truncate text-[10px] text-[#8a7960]">
                    {new Date(run.createdAt).toLocaleString()} · {run.contentType}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <div className="mt-1 border-t border-[#f1e8d8] pt-1">
          <Link
            href="/modules/bunny-tools/library"
            className="block rounded-lg px-2 py-1.5 text-[10px] text-amber-700 underline-offset-2 hover:bg-amber-50 hover:underline"
          >
            Open the full Library
          </Link>
        </div>
      </div>
    </details>
  );
}

export default BTSavedOutputsMenu;
