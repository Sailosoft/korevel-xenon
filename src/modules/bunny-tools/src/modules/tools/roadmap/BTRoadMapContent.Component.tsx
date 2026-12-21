"use client";

import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, Loader2, Search } from "lucide-react";
import { btDataDB } from "../../../BTDataDatabase";
import { btTruncate } from "../../../btFunctions";
import { BTModal } from "../../shared/BTModal";
import { BTOutputView } from "../../shared/BTOutputView";
import {
  btNormalizeRoadmapHabitExplanations,
  type BTRoadMapOutput,
} from "./BTRoadMap.Prompt";

interface BTRoadMapContentRow {
  id: string;
  habit: string;
  content: string;
  generatedAt: string;
  roadmapTitle: string;
  roadmapIdea: string;
  runId: string;
}

export function BTRoadMapContentComponent() {
  const runs = useLiveQuery(
    () => btDataDB.savedRuns.where("toolId").equals("roadmap").toArray(),
    [],
  );
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<BTRoadMapContentRow | null>(null);

  const rows = useMemo<BTRoadMapContentRow[]>(() => {
    const result: BTRoadMapContentRow[] = [];
    for (const run of runs ?? []) {
      const output =
        run.output && typeof run.output === "object" && !Array.isArray(run.output)
          ? (run.output as unknown as Partial<BTRoadMapOutput>)
          : {};
      const explanations = btNormalizeRoadmapHabitExplanations(
        output.habitExplanations,
      );
      if (explanations.length === 0) continue;
      const input = run.input ?? {};
      const roadmapIdea =
        typeof input.idea === "string" ? input.idea.trim() : "";
      for (const explanation of explanations) {
        result.push({
          id: `${run.id}:${explanation.habit}`,
          habit: explanation.habit,
          content: explanation.content,
          generatedAt: explanation.generatedAt || run.createdAt,
          roadmapTitle: run.title,
          roadmapIdea,
          runId: run.id,
        });
      }
    }
    return result.sort((a, b) =>
      b.generatedAt.localeCompare(a.generatedAt),
    );
  }, [runs]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter(
      (row) =>
        row.habit.toLowerCase().includes(term) ||
        row.roadmapTitle.toLowerCase().includes(term) ||
        row.roadmapIdea.toLowerCase().includes(term) ||
        row.content.toLowerCase().includes(term),
    );
  }, [rows, query]);

  return (
    <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-5">
      <header>
        <div className="flex items-center gap-2 text-[#92400e]">
          <BookOpen className="h-5 w-5" />
          <h1 className="text-xl font-bold text-[#2a2118]">RoadMapContent</h1>
        </div>
        <p className="mt-1 text-sm text-[#8a7960]">
          Every habit explanation generated from saved roadmaps, collected in one
          list.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#ece2d0] bg-white p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b9a88c]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search roadmap content…"
            className="bt-focus w-full rounded-xl border border-[#ece2d0] bg-[#fbf7ef] py-2 pl-9 pr-3 text-sm text-[#2a2118]"
          />
        </div>
        <span className="text-xs text-[#8a7960]">
          {runs === undefined ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            `${filtered.length} of ${rows.length}`
          )}
        </span>
      </div>

      {runs === undefined ? (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-[#ece2d0] bg-white">
          <Loader2 className="h-5 w-5 animate-spin text-amber-500" />
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ece2d0] bg-white p-12 text-center">
          <p className="text-sm font-medium text-[#5a4630]">
            No generated roadmap content yet
          </p>
          <p className="mt-1 text-xs text-[#8a7960]">
            Generate a roadmap and explain one of its habits to see it here.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ece2d0] bg-white p-12 text-center">
          <p className="text-sm font-medium text-[#5a4630]">
            No roadmap content matches this search
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => setSelected(row)}
              className="flex flex-col gap-1 rounded-xl border border-[#ece2d0] bg-white px-4 py-3 text-left transition-colors hover:bg-amber-50/60"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-[#2a2118]">
                  <BookOpen className="h-4 w-4 text-emerald-600" />
                  {row.habit}
                </span>
                <span className="text-[11px] text-[#8a7960]">
                  {new Date(row.generatedAt).toLocaleString()}
                </span>
              </div>
              <p className="text-[11px] text-[#8a7960]">
                {row.roadmapTitle}
                {row.roadmapIdea ? ` · ${row.roadmapIdea}` : ""}
              </p>
              <p className="text-xs text-[#5a4630]">
                {btTruncate(
                  row.content.replace(/[#*_`>\-\n]+/g, " ").replace(/\s+/g, " ").trim(),
                  220,
                )}
              </p>
            </button>
          ))}
        </div>
      )}

      <BTModal
        open={selected !== null}
        title={selected?.habit ?? "Roadmap content"}
        onClose={() => setSelected(null)}
        className="max-w-3xl"
        footer={
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-[#2a2118] hover:bg-amber-400"
          >
            Close
          </button>
        }
      >
        {selected && (
          <div className="flex flex-col gap-3">
            <p className="text-[11px] text-[#8a7960]">
              {selected.roadmapTitle}
              {selected.roadmapIdea ? ` · ${selected.roadmapIdea}` : ""} ·{" "}
              {new Date(selected.generatedAt).toLocaleString()}
            </p>
            <BTOutputView
              output={selected.content}
              contentType="markdown"
              emptyMessage="This roadmap content is empty."
            />
          </div>
        )}
      </BTModal>
    </div>
  );
}

export default BTRoadMapContentComponent;
