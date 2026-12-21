"use client";

import { useState } from "react";
import {
  Loader2,
  Maximize2,
  Sparkles,
  FlaskConical,
  Lightbulb,
  ArrowRight,
  Search,
  Beaker,
  ShieldAlert,
} from "lucide-react";
import { btErrorMessage } from "../../../btFunctions";
import { BTModal } from "../../shared/BTModal";
import { BTOutputView } from "../../shared/BTOutputView";
import type { BTBrainStormOutput } from "./BTBrainStorm.Prompt";

export interface BTBrainStormExpansionTarget {
  kind: "idea" | "wildcard";
  clusterIndex?: number;
  ideaIndex?: number;
  clusterTheme?: string;
  idea: string;
  rationale?: string;
}

interface ExpansionModalState {
  target: BTBrainStormExpansionTarget;
  content: string;
  loading: boolean;
  error: string | null;
}

export interface BTBrainStormOutputViewProps {
  output: BTBrainStormOutput;
  onFollowUp?: (prompt: string) => void;
  onExpandIdea?: (target: BTBrainStormExpansionTarget) => Promise<string>;
}

export function BTBrainStormOutputView({
  output,
  onFollowUp,
  onExpandIdea,
}: BTBrainStormOutputViewProps) {
  const [expansionModal, setExpansionModal] =
    useState<ExpansionModalState | null>(null);

  const ideaAction = (action: string, idea: string, rationale?: string) =>
    onFollowUp?.(
      action === "explore"
        ? `Explore deeper: ${idea}. ${rationale ?? ""}`.trim()
        : action === "experiment"
          ? `Turn into a concrete experiment with metric, timebox, and falsification: ${idea}`
          : `Challenge and poke holes in this idea, including failure modes: ${idea}`,
    );

  const openExpansion = async (
    target: BTBrainStormExpansionTarget,
    existing?: string,
  ) => {
    if (existing) {
      setExpansionModal({
        target,
        content: existing,
        loading: false,
        error: null,
      });
      return;
    }
    if (!onExpandIdea) return;
    setExpansionModal({ target, content: "", loading: true, error: null });
    try {
      const content = await onExpandIdea(target);
      setExpansionModal({ target, content, loading: false, error: null });
    } catch (error) {
      setExpansionModal({
        target,
        content: "",
        loading: false,
        error: btErrorMessage(error),
      });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {output.themeClusters.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {output.themeClusters.map((cluster, clusterIndex) => (
            <div
              key={`${cluster.theme}-${clusterIndex}`}
              className="rounded-xl border border-[#ece2d0] bg-white p-4"
            >
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#2a2118]">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                {cluster.theme || "Untitled theme"}
              </h3>
              <ul className="mt-2 flex flex-col gap-2">
                {cluster.ideas.map((idea, ideaIndex) => {
                  const target: BTBrainStormExpansionTarget = {
                    kind: "idea",
                    clusterIndex,
                    ideaIndex,
                    clusterTheme: cluster.theme,
                    idea: idea.idea,
                    rationale: idea.rationale,
                  };
                  return (
                    <li
                      key={`${idea.idea}-${ideaIndex}`}
                      className="rounded-lg bg-[#fbf7ef] p-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-[#2a2118]">
                          {idea.idea}
                        </p>
                        {(idea.expansion || onExpandIdea) && (
                          <button
                            type="button"
                            onClick={() =>
                              void openExpansion(target, idea.expansion)
                            }
                            className={`flex-shrink-0 rounded-full p-1 hover:bg-amber-200 ${
                              idea.expansion ? "text-emerald-700" : "text-amber-700"
                            }`}
                            title={
                              idea.expansion ? "View expansion" : "Expand idea"
                            }
                            aria-label={
                              idea.expansion ? "View expansion" : "Expand idea"
                            }
                          >
                            <Maximize2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      {idea.rationale && (
                        <p className="mt-0.5 text-xs text-[#8a7960]">
                          {idea.rationale}
                        </p>
                      )}
                      {onFollowUp && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              ideaAction("explore", idea.idea, idea.rationale)
                            }
                            className="flex items-center gap-1 rounded-full bg-amber-100/70 px-2 py-0.5 text-[10px] text-[#5a4630] hover:bg-amber-200"
                          >
                            <Search className="h-2.5 w-2.5" /> Explore deeper
                          </button>
                          <button
                            type="button"
                            onClick={() => ideaAction("experiment", idea.idea)}
                            className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-800 hover:bg-emerald-100"
                          >
                            <Beaker className="h-2.5 w-2.5" /> Turn into experiment
                          </button>
                          <button
                            type="button"
                            onClick={() => ideaAction("challenge", idea.idea)}
                            className="flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] text-rose-700 hover:bg-rose-100"
                          >
                            <ShieldAlert className="h-2.5 w-2.5" /> Poke holes
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}

      {output.wildcards.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#2a2118]">
            <Sparkles className="h-4 w-4 text-fuchsia-500" />
            Wildcards
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {output.wildcards.map((wildcard, index) => {
              const target: BTBrainStormExpansionTarget = {
                kind: "wildcard",
                ideaIndex: index,
                idea: wildcard.idea,
                rationale: wildcard.whyItMightWork,
              };
              return (
                <div
                  key={`${wildcard.idea}-${index}`}
                  className="rounded-xl border border-fuchsia-200 bg-fuchsia-50/60 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-[#2a2118]">
                      {wildcard.idea}
                    </p>
                    {(wildcard.expansion || onExpandIdea) && (
                      <button
                        type="button"
                        onClick={() =>
                          void openExpansion(target, wildcard.expansion)
                        }
                        className={`flex-shrink-0 rounded-full p-1 hover:bg-fuchsia-200 ${
                          wildcard.expansion
                            ? "text-emerald-700"
                            : "text-fuchsia-700"
                        }`}
                        title={
                          wildcard.expansion ? "View expansion" : "Expand idea"
                        }
                        aria-label={
                          wildcard.expansion ? "View expansion" : "Expand idea"
                        }
                      >
                        <Maximize2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  {wildcard.whyItMightWork && (
                    <p className="mt-1 text-xs text-[#7a4b6e]">
                      <span className="font-semibold">Why it might work: </span>
                      {wildcard.whyItMightWork}
                    </p>
                  )}
                  {onFollowUp && (
                    <button
                      type="button"
                      onClick={() =>
                        ideaAction(
                          "explore",
                          wildcard.idea,
                          wildcard.whyItMightWork,
                        )
                      }
                      className="mt-2 flex items-center gap-1 rounded-full bg-fuchsia-100 px-2 py-0.5 text-[10px] text-fuchsia-800 hover:bg-fuchsia-200"
                    >
                      <Search className="h-2.5 w-2.5" /> Explore deeper
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {output.nextExperiments.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#2a2118]">
            <FlaskConical className="h-4 w-4 text-emerald-500" />
            Next experiments
          </h3>
          <div className="flex flex-col gap-2">
            {output.nextExperiments.map((experiment, index) => (
              <div
                key={`${experiment.experiment}-${index}`}
                className="flex flex-col gap-1 rounded-xl border border-[#ece2d0] bg-white p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm text-[#2a2118]">
                    {experiment.experiment}
                  </p>
                  {experiment.successMetric && (
                    <span className="flex-shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                      {experiment.successMetric}
                    </span>
                  )}
                </div>
                {(experiment.timebox || experiment.falsification) && (
                  <p className="text-[11px] text-[#8a7960]">
                    {experiment.timebox && (
                      <span className="mr-2 rounded-full bg-amber-50 px-2 py-0.5 text-amber-800">
                        Timebox: {experiment.timebox}
                      </span>
                    )}
                    {experiment.falsification && (
                      <span>Falsified if: {experiment.falsification}</span>
                    )}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {onFollowUp && (output.followUpPrompts?.length ?? 0) > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#2a2118]">
            <ArrowRight className="h-4 w-4 text-amber-600" />
            Follow-up angles
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {output.followUpPrompts!.map((prompt, index) => (
              <button
                key={`${prompt}-${index}`}
                type="button"
                onClick={() => onFollowUp(prompt)}
                className="rounded-full border border-[#ece2d0] bg-white px-3 py-1.5 text-xs text-[#5a4630] hover:bg-amber-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      <BTModal
        open={expansionModal !== null}
        title={expansionModal?.target.idea ?? "Idea expansion"}
        onClose={() => setExpansionModal(null)}
        className="max-w-2xl"
        footer={
          <button
            type="button"
            onClick={() => setExpansionModal(null)}
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-[#2a2118] hover:bg-amber-400"
          >
            Close
          </button>
        }
      >
        {expansionModal?.loading && (
          <div className="flex items-center gap-2 text-sm text-[#8a7960]">
            <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
            Expanding this idea…
          </div>
        )}
        {expansionModal?.error && (
          <div className="flex flex-col items-start gap-2">
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {expansionModal.error}
            </p>
            <button
              type="button"
              onClick={() =>
                void openExpansion(expansionModal.target)
              }
              className="rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
            >
              Retry
            </button>
          </div>
        )}
        {expansionModal?.content && (
          <BTOutputView
            output={expansionModal.content}
            contentType="markdown"
            emptyMessage="This expansion is empty."
          />
        )}
      </BTModal>
    </div>
  );
}

export default BTBrainStormOutputView;
