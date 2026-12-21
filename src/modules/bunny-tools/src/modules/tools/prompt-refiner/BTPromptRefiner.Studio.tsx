"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Loader2, Play, Plus, Trash2 } from "lucide-react";
import { btCopyText } from "../../../btFunctions.export";
import type { BTRunContext, BTRunVersion } from "../../../types/BTTypes";
import { BTOutputView } from "../../shared/BTOutputView";
import { BTButton, BTField, BTTextArea } from "../../shared/BTForm";
import { btEvaluatePromptCandidate } from "./BTPromptRefiner.Server";

interface Candidate {
  id: string;
  label: string;
  prompt: string;
  versionId?: string;
  custom?: boolean;
}

interface CustomCandidate {
  id: string;
  prompt: string;
}

interface CandidateResult {
  status: "idle" | "running" | "done" | "error";
  output?: string;
  error?: string;
}

export interface BTPromptRefinerStudioProps {
  initialPrompt: string;
  versions: BTRunVersion[];
  currentPrompt: string;
  context: BTRunContext;
  onUsePrompt: (prompt: string, versionId?: string) => void;
}

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `variant-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function BTPromptRefinerStudio({
  initialPrompt,
  versions,
  currentPrompt,
  context,
  onUsePrompt,
}: BTPromptRefinerStudioProps) {
  const [testInput, setTestInput] = useState("");
  const [customs, setCustoms] = useState<CustomCandidate[]>([]);
  const [results, setResults] = useState<Record<string, CandidateResult>>({});
  const [running, setRunning] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const candidates = useMemo<Candidate[]>(() => {
    const list: Candidate[] = [];
    if (initialPrompt.trim()) {
      list.push({
        id: "initial",
        label: "Initial prompt",
        prompt: initialPrompt,
      });
    }
    versions.forEach((version, index) => {
      if (typeof version.output !== "string" || !version.output.trim()) return;
      list.push({
        id: version.id,
        label: `v${index + 1}: ${version.label}`,
        prompt: version.output,
        versionId: version.id,
      });
    });
    if (
      currentPrompt.trim() &&
      !list.some((candidate) => candidate.prompt === currentPrompt)
    ) {
      list.push({
        id: "current",
        label: "Current refined prompt",
        prompt: currentPrompt,
      });
    }
    customs.forEach((custom, index) => {
      list.push({
        id: custom.id,
        label: `Variant ${index + 1}`,
        prompt: custom.prompt,
        custom: true,
      });
    });
    return list;
  }, [initialPrompt, versions, currentPrompt, customs]);

  const updateCustom = (id: string, prompt: string) => {
    setCustoms((previous) =>
      previous.map((item) => (item.id === id ? { ...item, prompt } : item)),
    );
    setResults((previous) => {
      if (!previous[id]) return previous;
      const next = { ...previous };
      delete next[id];
      return next;
    });
  };

  const addCustom = () => {
    if (candidates.length >= 6) return;
    const id = createId();
    setCustoms((previous) => [
      ...previous,
      { id, prompt: currentPrompt || initialPrompt },
    ]);
  };

  const removeCustom = (id: string) => {
    setCustoms((previous) => previous.filter((item) => item.id !== id));
    setResults((previous) => {
      if (!previous[id]) return previous;
      const next = { ...previous };
      delete next[id];
      return next;
    });
  };

  const compare = async () => {
    const input = testInput.trim();
    if (!input || candidates.length === 0 || running) return;
    setRunning(true);
    setResults(
      Object.fromEntries(
        candidates.map((candidate) => [
          candidate.id,
          { status: "running" as const },
        ]),
      ),
    );
    await Promise.all(
      candidates.map(async (candidate) => {
        try {
          const result = await btEvaluatePromptCandidate({
            prompt: candidate.prompt,
            testInput: input,
            context,
          });
          setResults((previous) => ({
            ...previous,
            [candidate.id]: { status: "done", output: result.output },
          }));
        } catch (error) {
          setResults((previous) => ({
            ...previous,
            [candidate.id]: {
              status: "error",
              error:
                error instanceof Error
                  ? error.message
                  : "Evaluation failed. Please try again.",
            },
          }));
        }
      }),
    );
    setRunning(false);
  };

  const copyOutput = async (id: string, text: string) => {
    if (await btCopyText(text)) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    }
  };

  return (
    <section className="rounded-xl border border-[#ece2d0] bg-white p-3">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#8a7960]">
            Prompt Studio
          </h3>
          <p className="mt-0.5 text-[11px] text-[#8a7960]">
            Test the initial prompt, refined versions, and custom variants on the
            same input and compare their outputs side by side.
          </p>
        </div>
        <BTButton
          variant="secondary"
          onClick={addCustom}
          disabled={candidates.length >= 6}
        >
          <Plus className="h-3.5 w-3.5" /> Add variant
        </BTButton>
      </div>

      <BTField label="Test input" required>
        <BTTextArea
          value={testInput}
          onChange={(event) => {
            setTestInput(event.target.value);
            setResults({});
          }}
          className="min-h-24"
          placeholder="Paste a sample user input to test each prompt against…"
        />
      </BTField>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-[#8a7960]">
          {candidates.length} prompt(s) ready
        </span>
        <BTButton
          onClick={() => void compare()}
          disabled={running || !testInput.trim() || candidates.length === 0}
        >
          {running ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Play className="h-3.5 w-3.5" />
          )}
          {running ? "Comparing…" : "Compare outputs"}
        </BTButton>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-2">
        {candidates.map((candidate) => {
          const result = results[candidate.id] ?? { status: "idle" };
          return (
            <div
              key={candidate.id}
              className="flex min-w-0 flex-col gap-2 rounded-xl border border-[#ece2d0] bg-[#fbf7ef] p-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <span className="text-xs font-semibold text-[#2a2118]">
                  {candidate.label}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {candidate.versionId && candidate.prompt !== currentPrompt && (
                    <button
                      type="button"
                      onClick={() =>
                        onUsePrompt(candidate.prompt, candidate.versionId)
                      }
                      className="rounded-lg border border-[#ece2d0] bg-white px-2 py-1 text-[10px] font-medium text-[#5a4630] hover:bg-amber-50"
                    >
                      Use this prompt
                    </button>
                  )}
                  {!candidate.versionId && candidate.prompt !== currentPrompt && (
                    <button
                      type="button"
                      onClick={() => onUsePrompt(candidate.prompt)}
                      className="rounded-lg border border-[#ece2d0] bg-white px-2 py-1 text-[10px] font-medium text-[#5a4630] hover:bg-amber-50"
                    >
                      Use this prompt
                    </button>
                  )}
                  {candidate.custom && (
                    <button
                      type="button"
                      onClick={() => removeCustom(candidate.id)}
                      className="rounded-lg border border-[#ece2d0] bg-white p-1 text-rose-600 hover:bg-rose-50"
                      title="Remove variant"
                      aria-label="Remove variant"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {candidate.custom ? (
                <BTTextArea
                  value={candidate.prompt}
                  onChange={(event) =>
                    updateCustom(candidate.id, event.target.value)
                  }
                  className="min-h-28 text-xs"
                  placeholder="Edit this prompt variant…"
                />
              ) : (
                <pre className="bt-scroll max-h-40 overflow-auto whitespace-pre-wrap rounded-lg border border-[#ece2d0] bg-white p-2.5 text-[11px] text-[#3a2f22]">
                  {candidate.prompt}
                </pre>
              )}

              <div className="flex min-w-0 flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8a7960]">
                    Output
                  </span>
                  {result.status === "done" && result.output && (
                    <button
                      type="button"
                      onClick={() =>
                        void copyOutput(candidate.id, result.output ?? "")
                      }
                      className="flex items-center gap-1 rounded-lg border border-[#ece2d0] bg-white px-2 py-0.5 text-[10px] font-medium text-[#5a4630] hover:bg-amber-50"
                    >
                      {copiedId === candidate.id ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedId === candidate.id ? "Copied" : "Copy"}
                    </button>
                  )}
                </div>
                {result.status === "running" && (
                  <div className="flex items-center gap-2 text-xs text-[#8a7960]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
                    Running prompt…
                  </div>
                )}
                {result.status === "error" && (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs text-rose-700">
                    {result.error}
                  </p>
                )}
                {result.status === "done" && result.output && (
                  <div className="rounded-lg border border-[#ece2d0] bg-white p-2">
                    <BTOutputView
                      output={result.output}
                      contentType="markdown"
                      emptyMessage="No output."
                    />
                  </div>
                )}
                {result.status === "idle" && (
                  <p className="text-[11px] text-[#8a7960]">
                    Run the comparison to see this prompt&apos;s output.
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default BTPromptRefinerStudio;
