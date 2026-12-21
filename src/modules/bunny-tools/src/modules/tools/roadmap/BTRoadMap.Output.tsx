"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { registerBuiltinAdapters, RenderView } from "@/src/modules/render";
import { btErrorMessage } from "../../../btFunctions";
import type { BTAiConfig } from "../../../types/BTTypes";
import { BTGoogleSearchModal } from "../../shared/BTGoogleSearchModal";
import {
  btNormalizeRoadmapHabitExplanations,
  type BTRoadMapOutput,
  type BTRoadMapPhase,
} from "./BTRoadMap.Prompt";
import { btExpandHabit } from "./BTRoadMap.Server";

let btRoadmapAdaptersRegistered = false;

interface HabitState {
  habit: string;
  content: string;
  loading: boolean;
  error: string | null;
}

function PhaseList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8a7960]">
        {title}
      </p>
      <ul className="mt-1 flex flex-col gap-1">
        {items.map((item, index) => (
          <li
            key={`${item}-${index}`}
            className="flex items-start gap-2 text-sm text-[#5a4630]"
          >
            <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface BTRoadMapOutputViewProps {
  output: BTRoadMapOutput;
  aiConfig?: BTAiConfig;
  onHabitGenerated?: (habit: string, content: string) => void | Promise<void>;
}

/**
 * Phase accordion. Every phase is expanded by default; only phases the user
 * closes are tracked, so new roadmaps (remounted via `key`) start fully open.
 */
function PhasesAccordion({ phases }: { phases: BTRoadMapPhase[] }) {
  const [collapsed, setCollapsed] = useState<Set<number>>(() => new Set());

  const toggle = (index: number) => {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-2">
      {phases.map((phase, index) => {
        const open = !collapsed.has(index);
        return (
          <div
            key={`${phase.name}-${index}`}
            className="overflow-hidden rounded-xl border border-[#ece2d0] bg-white"
          >
            <button
              type="button"
              onClick={() => toggle(index)}
              className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-[#2a2118]">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500/20 text-[11px] font-bold text-amber-800">
                  {index + 1}
                </span>
                {phase.name}
              </span>
              <span className="flex items-center gap-2 text-xs text-[#8a7960]">
                {phase.duration}
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    open ? "rotate-180" : ""
                  }`}
                />
              </span>
            </button>
            {open && (
              <div className="flex flex-col gap-3 border-t border-[#f1e8d8] px-4 py-3">
                <PhaseList title="Goals" items={phase.goals} />
                <PhaseList title="Milestones" items={phase.milestones} />
                <PhaseList title="Action items" items={phase.actionItems} />
                <PhaseList
                  title="Practice projects"
                  items={phase.practiceProjects}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function BTRoadMapOutputView({
  output,
  aiConfig,
  onHabitGenerated,
}: BTRoadMapOutputViewProps) {
  const phaseKey = output.phases.map((phase) => phase.name).join("|");
  const [habitState, setHabitState] = useState<HabitState | null>(null);
  const [searchQuery, setSearchQuery] = useState<string | null>(null);

  const explanations = useMemo(
    () => btNormalizeRoadmapHabitExplanations(output.habitExplanations),
    [output.habitExplanations],
  );
  const explanationsByHabit = useMemo(
    () => new Map(explanations.map((item) => [item.habit, item])),
    [explanations],
  );
  const generatedCount = useMemo(
    () => output.habits.filter((habit) => explanationsByHabit.has(habit)).length,
    [output.habits, explanationsByHabit],
  );

  useEffect(() => {
    if (btRoadmapAdaptersRegistered) return;
    registerBuiltinAdapters();
    btRoadmapAdaptersRegistered = true;
  }, []);

  const openHabit = async (habit: string) => {
    const existing = explanationsByHabit.get(habit);
    if (existing) {
      setHabitState({
        habit,
        content: existing.content,
        loading: false,
        error: null,
      });
      return;
    }
    if (!onHabitGenerated) return;
    setHabitState({ habit, content: "", loading: true, error: null });
    try {
      const text = await btExpandHabit({
        habit,
        theme: output.summary,
        aiConfig,
        temperature: aiConfig?.temperature,
      });
      await onHabitGenerated(habit, text);
      setHabitState({ habit, content: text, loading: false, error: null });
    } catch (error) {
      setHabitState({
        habit,
        content: "",
        loading: false,
        error: btErrorMessage(error),
      });
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {output.summary && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-[#5a4630]">
          {output.summary}
        </p>
      )}

      <PhasesAccordion key={phaseKey} phases={output.phases} />

      {output.skills.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Skills</h3>
          <div className="flex flex-wrap gap-1.5">
            {output.skills.map((skill, index) => (
              <span
                key={`${skill}-${index}`}
                className="flex items-center gap-1 rounded-full bg-amber-100/70 py-1 pl-2.5 pr-1 text-xs text-[#5a4630]"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => setSearchQuery(skill)}
                  className="rounded-full p-1 text-amber-700 hover:bg-amber-200"
                  title={`Search "${skill}"`}
                >
                  <Search className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {output.habits.length > 0 && (
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#2a2118]">Habits</h3>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-800">
              {generatedCount}/{output.habits.length} explained
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {output.habits.map((habit, index) => {
              const generated = explanationsByHabit.has(habit);
              return (
                <span
                  key={`${habit}-${index}`}
                  className="flex items-center gap-1 rounded-full bg-emerald-50 py-1 pl-2.5 pr-1 text-xs text-emerald-800"
                >
                  {habit}
                  {(generated || onHabitGenerated) && (
                    <button
                      type="button"
                      onClick={() => void openHabit(habit)}
                      className="rounded-full p-1 text-emerald-700 hover:bg-emerald-100"
                      title={
                        generated
                          ? `View explanation for "${habit}"`
                          : `Explain "${habit}"`
                      }
                    >
                      {generated ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <BookOpen className="h-3 w-3" />
                      )}
                    </button>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {output.resources.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Resources</h3>
          <div className="flex flex-col gap-1.5">
            {output.resources.map((resource, index) => (
              <button
                key={`${resource}-${index}`}
                type="button"
                onClick={() => setSearchQuery(resource)}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#ece2d0] bg-white px-3 py-2 text-left text-sm text-[#5a4630] hover:bg-amber-50"
              >
                <span>{resource}</span>
                <Search className="h-3.5 w-3.5 flex-shrink-0 text-amber-600" />
              </button>
            ))}
          </div>
        </div>
      )}

      {habitState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between gap-2 border-b border-[#ece2d0] px-4 py-3">
              <h3 className="text-sm font-semibold text-[#2a2118]">
                {habitState.habit}
              </h3>
              <button
                type="button"
                onClick={() => setHabitState(null)}
                className="rounded-lg p-1 text-[#7a6547] hover:bg-[#f1e8d8]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="bt-scroll overflow-auto px-4 py-3">
              {habitState.loading && (
                <div className="flex items-center gap-2 text-sm text-[#8a7960]">
                  <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
                  Writing an explainer…
                </div>
              )}
              {habitState.error && (
                <div className="flex flex-col items-start gap-2">
                  <p className="text-sm text-rose-600">{habitState.error}</p>
                  {onHabitGenerated && (
                    <button
                      type="button"
                      onClick={() => void openHabit(habitState.habit)}
                      className="rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}
              {habitState.content && (
                <RenderView format="markdown" content={habitState.content} />
              )}
            </div>
          </div>
        </div>
      )}

      <BTGoogleSearchModal
        query={searchQuery}
        onClose={() => setSearchQuery(null)}
      />
    </div>
  );
}

export default BTRoadMapOutputView;
