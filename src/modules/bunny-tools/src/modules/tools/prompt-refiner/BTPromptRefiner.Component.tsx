"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTSaveBar } from "../../shared/BTSaveBar";
import {
  BTButton,
  BTField,
  BTRunButton,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import type { BTRunVersion } from "../../../types/BTTypes";
import {
  BT_PROMPT_REFINER_TEMPLATE,
  type BTPromptRefinerInput,
  type BTPromptRefinerOutput,
} from "./BTPromptRefiner.Prompt";
import { btRefinePrompt, btRunPromptRefiner } from "./BTPromptRefiner.Server";
import { BTPromptRefinerOutputView } from "./BTPromptRefiner.Output";
import { BTPromptRefinerStudio } from "./BTPromptRefiner.Studio";

const TOOL = btGetTool("prompt-refiner")!;

const EMPTY: BTPromptRefinerInput = {
  initialPrompt: "",
  goal: "",
  targetModel: "",
  constraints: "",
};

interface RefineMessage {
  role: "user" | "assistant";
  content: string;
}

function nextVersionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `v-${Date.now()}`;
}

export function BTPromptRefinerComponent() {
  const [input, setInput] = useState<BTPromptRefinerInput>(EMPTY);
  const [output, setOutput] = useState<BTPromptRefinerOutput | null>(null);
  const [versions, setVersions] = useState<BTRunVersion[]>([]);
  const [currentVersionId, setCurrentVersionId] = useState<string | undefined>();
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [instruction, setInstruction] = useState("");
  const [refineRunning, setRefineRunning] = useState(false);
  const [messages, setMessages] = useState<RefineMessage[]>([]);
  const ctx = useBTToolContext(TOOL, BT_PROMPT_REFINER_TEMPLATE, [
    "initialPrompt",
    "goal",
    "targetModel",
    "constraints",
  ]);

  const set = (patch: Partial<BTPromptRefinerInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const result = await btRunPromptRefiner(input, ctx.context);
      const versionId = nextVersionId();
      setOutput(result);
      setVersions([
        {
          id: versionId,
          createdAt: new Date().toISOString(),
          label: "Initial refinement",
          output: result.prompt,
        },
      ]);
      setCurrentVersionId(versionId);
      setMessages([]);
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const refine = async () => {
    const text = instruction.trim();
    if (!text || !output || refineRunning) return;
    setInstruction("");
    setRefineRunning(true);
    setError(null);
    const history = messages.filter((message) => message.content.trim().length > 0);
    setMessages((previous) => [...previous, { role: "user", content: text }]);
    try {
      const result = await btRefinePrompt({
        currentPrompt: output.prompt,
        instruction: text,
        history,
        context: ctx.context,
      });
      const versionId = nextVersionId();
      setOutput(result);
      setVersions((previous) => [
        ...previous,
        {
          id: versionId,
          createdAt: new Date().toISOString(),
          label: text.length > 48 ? `${text.slice(0, 48)}…` : text,
          instruction: text,
          output: result.prompt,
        },
      ]);
      setCurrentVersionId(versionId);
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            result.changes.length > 0
              ? result.changes.map((change) => `- ${change}`).join("\n")
              : "Updated the prompt.",
        },
      ]);
    } catch (refineError) {
      setError(btErrorMessage(refineError));
    } finally {
      setRefineRunning(false);
    }
  };

  const restore = (version: BTRunVersion) => {
    setCurrentVersionId(version.id);
    if (typeof version.output === "string") {
      setOutput((previous) => ({
        prompt: version.output as string,
        changes: previous?.changes ?? [],
        suggestions: previous?.suggestions ?? [],
      }));
    }
  };

  const applyStudioPrompt = (prompt: string, versionId?: string) => {
    const version = versionId
      ? versions.find((item) => item.id === versionId)
      : undefined;
    if (version) {
      restore(version);
      return;
    }
    const id = nextVersionId();
    setOutput((previous) => ({
      prompt,
      changes: previous?.changes ?? [],
      suggestions: previous?.suggestions ?? [],
    }));
    setVersions((previous) => [
      ...previous,
      {
        id,
        createdAt: new Date().toISOString(),
        label: "Prompt Studio pick",
        output: prompt,
      },
    ]);
    setCurrentVersionId(id);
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
          <BTField label="Initial prompt" required>
            <BTTextArea
              value={input.initialPrompt}
              onChange={(event) => set({ initialPrompt: event.target.value })}
              maxLength={BT_LIMITS.textField}
              className="min-h-40"
              placeholder="Paste the prompt you want to improve…"
            />
          </BTField>
          <BTField label="Goal / target task">
            <BTTextInput
              value={input.goal}
              onChange={(event) => set({ goal: event.target.value })}
              placeholder="What should the prompt accomplish?"
            />
          </BTField>
          <BTField label="Target model">
            <BTTextInput
              value={input.targetModel}
              onChange={(event) => set({ targetModel: event.target.value })}
              placeholder="e.g. GPT, Claude, Gemini, local model"
            />
          </BTField>
          <BTField label="Constraints">
            <BTTextArea
              value={input.constraints}
              onChange={(event) => set({ constraints: event.target.value })}
              className="min-h-20"
              placeholder="Tone, output format, things to avoid…"
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Refine prompt"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        output ? (
          <div className="flex flex-col gap-3">
            {versions.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8a7960]">
                  Versions
                </span>
                {versions.map((version, index) => (
                  <button
                    key={version.id}
                    type="button"
                    onClick={() => restore(version)}
                    title={version.instruction || version.label}
                    className={`max-w-[180px] truncate rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      version.id === currentVersionId
                        ? "bg-amber-500 text-[#2a2118]"
                        : "bg-amber-500/10 text-[#7a6547] hover:bg-amber-500/20"
                    }`}
                  >
                    v{index + 1}: {version.label}
                  </button>
                ))}
              </div>
            )}
            <BTPromptRefinerOutputView
              prompt={output.prompt}
              changes={output.changes}
              suggestions={output.suggestions}
            />

            <section className="rounded-xl border border-[#ece2d0] bg-white p-3">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#8a7960]">
                Interactive refinement
              </h3>
              {messages.length > 0 && (
                <div className="bt-scroll mb-2 flex max-h-48 flex-col gap-1.5 overflow-auto">
                  {messages.map((message, index) => (
                    <div
                      key={index}
                      className={`rounded-lg px-2.5 py-1.5 text-xs whitespace-pre-wrap ${
                        message.role === "user"
                          ? "ml-auto max-w-[88%] bg-amber-500/15 text-[#4a3720]"
                          : "mr-auto max-w-[92%] bg-[#fbf7ef] text-[#3a2f22]"
                      }`}
                    >
                      {message.content}
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-1.5">
                <BTTextInput
                  value={instruction}
                  onChange={(event) => setInstruction(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void refine();
                    }
                  }}
                  placeholder="e.g. make it stricter about JSON output"
                  className="py-1.5 text-xs"
                />
                <BTButton
                  onClick={() => void refine()}
                  disabled={refineRunning || !instruction.trim()}
                  className="px-2.5 py-1.5"
                >
                  {refineRunning ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                </BTButton>
              </div>
            </section>

            <BTPromptRefinerStudio
              initialPrompt={input.initialPrompt}
              versions={versions}
              currentPrompt={output.prompt}
              context={ctx.context}
              onUsePrompt={applyStudioPrompt}
            />
          </div>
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
            title={input.goal || "Refined prompt"}
            input={input as unknown as Record<string, unknown>}
            output={output.prompt}
            contentType="markdown"
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
            versions={versions}
            currentVersionId={currentVersionId}
          />
        ) : null
      }
    />
  );
}

export default BTPromptRefinerComponent;
