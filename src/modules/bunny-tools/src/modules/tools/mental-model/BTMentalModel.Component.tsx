"use client";

// BTMentalModel.Component.tsx — decision workspace: structured intake with
// weighted criteria, weighted analysis, red-team chat, and a decision journal.

import { useRef, useState } from "react";
import { MessageSquare, Plus, Send, Trash2 } from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { btComposePrompt } from "../../../btFunctions.prompt";
import { btStructuredToMarkdown } from "../../../btFunctions.export";
import { btApiHeaders } from "../../../BTSecurity";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTSaveBar } from "../../shared/BTSaveBar";
import {
  BTButton,
  BTField,
  BTNumberInput,
  BTRunButton,
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import type { BTDecisionRecord } from "../../../types/BTTypes";
import {
  BT_MENTAL_MODEL_CHAT_SYSTEM,
  BT_MENTAL_MODEL_TEMPLATE,
  btDefaultDecisionCriteria,
  type BTDecisionCriterion,
  type BTMentalModelInput,
  type BTMentalModelOutput,
} from "./BTMentalModel.Prompt";
import { btRunMentalModel } from "./BTMentalModel.Server";
import { BTMentalModelOutputView } from "./BTMentalModel.Output";
import { BTDecisionJournal } from "./BTDecisionJournal";

const TOOL = btGetTool("mental-model")!;
const KNOWN_VALUES = ["decision"];

const QUICK_ACTIONS = [
  "Argue against the recommendation",
  "What am I not seeing?",
  "Stress-test the assumptions",
  "Pre-mortem this",
];

const EMPTY: BTMentalModelInput = {
  decision: "",
  decisionType: "two-way",
  stakes: "",
  reversibility: "",
  timeHorizon: "",
  decisionBy: "",
  confidence: 60,
  values: "",
  stakeholders: "",
  context: "",
  options: "",
  constraints: "",
  criteria: btDefaultDecisionCriteria(),
  killCriteria: "",
};

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

function createCriterionId(): string {
  return `criterion-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function BTMentalModelComponent() {
  const [input, setInput] = useState<BTMentalModelInput>(EMPTY);
  const [output, setOutput] = useState<BTMentalModelOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatRunning, setChatRunning] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatAbort = useRef<AbortController | null>(null);

  const ctx = useBTToolContext(TOOL, BT_MENTAL_MODEL_TEMPLATE, KNOWN_VALUES);

  const set = (patch: Partial<BTMentalModelInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const updateCriterion = (
    index: number,
    patch: Partial<BTDecisionCriterion>,
  ) => {
    setInput((previous) => ({
      ...previous,
      criteria: previous.criteria.map((criterion, criterionIndex) =>
        criterionIndex === index ? { ...criterion, ...patch } : criterion,
      ),
    }));
  };

  const addCriterion = () => {
    setInput((previous) =>
      previous.criteria.length >= BT_LIMITS.decisionCriteria
        ? previous
        : {
            ...previous,
            criteria: [
              ...previous.criteria,
              { id: createCriterionId(), label: "", weight: 3 },
            ],
          },
    );
  };

  const removeCriterion = (index: number) => {
    setInput((previous) => ({
      ...previous,
      criteria: previous.criteria.filter(
        (_, criterionIndex) => criterionIndex !== index,
      ),
    }));
  };

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunMentalModel(input, ctx.context));
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const sendChat = async (preset?: string) => {
    const content = (preset ?? chatInput).trim();
    if (!content || chatRunning || !output) return;

    setChatRunning(true);
    setChatError(null);
    if (!preset) setChatInput("");

    const history = messages.filter(
      (message) => message.content.trim().length > 0,
    );
    setMessages([...history, { role: "user", content }]);
    setMessages((previous) => [
      ...previous,
      { role: "assistant", content: "" },
    ]);

    const composed = btComposePrompt(
      BT_MENTAL_MODEL_CHAT_SYSTEM,
      "",
      ctx.context,
    );
    const decisionBlock = `\n\n## Decision\n\n${input.decision}${
      input.context ? `\n\nContext: ${input.context}` : ""
    }`;
    const analysisBlock = `\n\n## Current Decision Analysis\n\n${btStructuredToMarkdown(
      output as unknown as Record<string, unknown>,
    )}`;

    const controller = new AbortController();
    chatAbort.current = controller;

    try {
      const response = await fetch("/api/bunny-tools/chat/stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...btApiHeaders(),
        },
        body: JSON.stringify({
          provider: ctx.context.aiConfig?.provider,
          model: ctx.context.aiConfig?.model,
          temperature: ctx.context.aiConfig?.temperature,
          messages: [
            {
              role: "system",
              content: `${composed.system}${decisionBlock}${analysisBlock}`,
            },
            ...history,
            { role: "user", content },
          ],
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(
          payload?.error || `Streaming failed (${response.status}).`,
        );
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("The browser could not read the stream.");
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((previous) => {
          const next = [...previous];
          const last = next[next.length - 1];
          if (last && last.role === "assistant") {
            next[next.length - 1] = {
              ...last,
              content: last.content + chunk,
            };
          }
          return next;
        });
      }
    } catch (streamError) {
      if ((streamError as Error).name === "AbortError") return;
      setChatError(btErrorMessage(streamError));
    } finally {
      setChatRunning(false);
      chatAbort.current = null;
    }
  };

  const openDecision = (record: BTDecisionRecord) => {
    const recordInput = (record.input ?? {}) as Partial<BTMentalModelInput>;
    const merged: BTMentalModelInput = { ...EMPTY, ...recordInput };
    merged.decisionType = recordInput.decisionType ?? "two-way";
    merged.confidence =
      typeof recordInput.confidence === "number"
        ? recordInput.confidence
        : EMPTY.confidence;
    merged.criteria =
      Array.isArray(recordInput.criteria) && recordInput.criteria.length > 0
        ? recordInput.criteria
        : btDefaultDecisionCriteria();
    setInput(merged);
    setOutput((record.output ?? null) as unknown as BTMentalModelOutput | null);
  };

  return (
    <BTToolLayout
      tool={TOOL}
      contextBar={
        <BTToolContextBar
          state={ctx}
          supportsAgent={TOOL.supportsAgent}
          supportsSkills={TOOL.supportsSkills}
          supportsVariables={TOOL.supportsVariables}
        />
      }
      error={error}
      onDismissError={() => setError(null)}
      onRetry={run}
      input={
        <>
          <BTField label="Decision / problem" required>
            <BTTextArea
              value={input.decision}
              onChange={(event) => set({ decision: event.target.value })}
              maxLength={BT_LIMITS.textField}
              className="min-h-24"
              placeholder="What are you deciding?"
            />
          </BTField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Decision type">
              <BTSelect
                value={input.decisionType}
                onChange={(event) =>
                  set({ decisionType: event.target.value as BTMentalModelInput["decisionType"] })
                }
                options={[
                  { value: "two-way", label: "Two-way door (reversible)" },
                  { value: "one-way", label: "One-way door (hard to reverse)" },
                ]}
              />
            </BTField>
            <BTField label="Stakes">
              <BTSelect
                value={input.stakes}
                onChange={(event) =>
                  set({ stakes: event.target.value as BTMentalModelInput["stakes"] })
                }
                options={[
                  { value: "", label: "Not set" },
                  { value: "low", label: "Low" },
                  { value: "medium", label: "Medium" },
                  { value: "high", label: "High" },
                ]}
              />
            </BTField>
            <BTField label="Reversibility">
              <BTSelect
                value={input.reversibility}
                onChange={(event) =>
                  set({
                    reversibility: event.target
                      .value as BTMentalModelInput["reversibility"],
                  })
                }
                options={[
                  { value: "", label: "Not set" },
                  { value: "easy", label: "Easily reversible" },
                  { value: "costly", label: "Costly to reverse" },
                  { value: "irreversible", label: "Irreversible" },
                ]}
              />
            </BTField>
            <BTField label="Confidence (0–100)">
              <BTNumberInput
                value={input.confidence}
                min={0}
                max={100}
                onChange={(event) =>
                  set({ confidence: Number(event.target.value) })
                }
              />
            </BTField>
            <BTField label="Time horizon">
              <BTTextInput
                value={input.timeHorizon}
                onChange={(event) => set({ timeHorizon: event.target.value })}
                placeholder="e.g. 6 months"
              />
            </BTField>
            <BTField label="Decide by">
              <BTTextInput
                type="date"
                value={input.decisionBy}
                onChange={(event) => set({ decisionBy: event.target.value })}
              />
            </BTField>
          </div>

          <BTField label="Values / goals">
            <BTTextArea
              value={input.values}
              onChange={(event) => set({ values: event.target.value })}
              className="min-h-16"
              placeholder="What matters most here? What would a good outcome look like?"
            />
          </BTField>

          <BTField label="Stakeholders">
            <BTTextInput
              value={input.stakeholders}
              onChange={(event) => set({ stakeholders: event.target.value })}
              placeholder="Who is affected or needs to agree?"
            />
          </BTField>

          <BTField label="Context">
            <BTTextArea
              value={input.context}
              onChange={(event) => set({ context: event.target.value })}
              className="min-h-24"
              placeholder="Background, stakes, people involved, timeline…"
            />
          </BTField>

          <BTField label="Options">
            <BTTextArea
              value={input.options}
              onChange={(event) => set({ options: event.target.value })}
              className="min-h-20"
              placeholder="List the options you are considering."
            />
          </BTField>

          <BTField label="Constraints">
            <BTTextInput
              value={input.constraints}
              onChange={(event) => set({ constraints: event.target.value })}
              placeholder="Budget, time, reversibility, values…"
            />
          </BTField>

          <div className="rounded-xl border border-[#ece2d0] bg-white p-2">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#5a4630]">
                Decision criteria ({input.criteria.length}/
                {BT_LIMITS.decisionCriteria})
              </span>
              <BTButton
                variant="secondary"
                onClick={addCriterion}
                disabled={input.criteria.length >= BT_LIMITS.decisionCriteria}
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </BTButton>
            </div>
            <div className="flex flex-col gap-2">
              {input.criteria.map((criterion, index) => (
                <div key={criterion.id} className="flex items-center gap-2">
                  <BTTextInput
                    value={criterion.label}
                    onChange={(event) =>
                      updateCriterion(index, { label: event.target.value })
                    }
                    placeholder={`Criterion ${index + 1}`}
                    className="min-w-0 flex-1 text-xs"
                  />
                  <label className="flex items-center gap-1 text-[10px] text-[#8a7960]">
                    W
                    <BTNumberInput
                      value={criterion.weight}
                      min={1}
                      max={5}
                      onChange={(event) =>
                        updateCriterion(index, {
                          weight: Math.min(
                            5,
                            Math.max(1, Number(event.target.value) || 1),
                          ),
                        })
                      }
                      className="w-14 text-xs"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => removeCriterion(index)}
                    className="rounded p-1 text-rose-600 hover:bg-rose-50"
                    title="Remove criterion"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {input.criteria.length === 0 && (
                <p className="text-[11px] text-[#8a7960]">
                  No criteria — the model will derive them.
                </p>
              )}
            </div>
          </div>

          <BTField label="Kill criteria (what would change your mind)">
            <BTTextArea
              value={input.killCriteria}
              onChange={(event) => set({ killCriteria: event.target.value })}
              className="min-h-16"
              placeholder="One per line. What evidence would make you reverse this?"
            />
          </BTField>

          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Analyze decision"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        output ? (
          <BTMentalModelOutputView
            output={output}
            criteria={input.criteria}
            input={input}
          />
        ) : (
          <div className="flex min-h-48 items-center justify-center p-6 text-sm text-[#8a7960]">
            Run the tool to see output here.
          </div>
        )
      }
      saveBar={
        output ? (
          <BTSaveBar
            tool={TOOL}
            title={`Mental model: ${input.decision}`}
            input={input as unknown as Record<string, unknown>}
            output={output as unknown as Record<string, unknown>}
            contentType="markdown"
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
          />
        ) : null
      }
    >
      {output && (
        <section className="bt-card">
          <div className="bt-card-header flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-amber-600" />
              Red-team chat
            </span>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  chatAbort.current?.abort();
                  setMessages([]);
                }}
                className="text-xs text-[#8a7960] underline"
              >
                clear
              </button>
            )}
          </div>
          <div className="bt-card-body flex flex-col gap-3">
            {messages.length === 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-sm text-[#8a7960]">
                  Pressure-test the analysis. Chat is ephemeral and is not saved.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_ACTIONS.map((action) => (
                    <button
                      key={action}
                      type="button"
                      onClick={() => void sendChat(action)}
                      disabled={chatRunning}
                      className="rounded-full border border-[#ece2d0] bg-white px-2.5 py-1 text-[11px] text-[#5a4630] transition-colors hover:bg-amber-50 disabled:opacity-50"
                    >
                      {action}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="max-h-72 space-y-2 overflow-auto">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`rounded-xl px-3 py-2 text-sm ${
                    message.role === "user"
                      ? "ml-auto max-w-[85%] bg-amber-500/15 text-[#4a3720]"
                      : "mr-auto max-w-[92%] bg-[#fbf7ef] text-[#3a2f22]"
                  }`}
                >
                  <p className="whitespace-pre-wrap">
                    {message.content || "…"}
                  </p>
                </div>
              ))}
            </div>
            {chatError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {chatError}
              </div>
            )}
            <div className="flex gap-2">
              <BTTextInput
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void sendChat();
                  }
                }}
                placeholder="Challenge the recommendation, assumptions, or evidence…"
              />
              <BTButton
                onClick={() => void sendChat()}
                disabled={chatRunning || !chatInput.trim()}
              >
                <Send className="h-3.5 w-3.5" />
                {chatRunning ? "Streaming…" : "Send"}
              </BTButton>
            </div>
          </div>
        </section>
      )}

      <BTDecisionJournal
        input={input}
        output={output}
        onOpen={openDecision}
      />
    </BTToolLayout>
  );
}

export default BTMentalModelComponent;
