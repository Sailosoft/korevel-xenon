"use client";

// BTEmail.Component.tsx — Email rewriter with standard / structured / tones
// output modes, optional context, a plain-text toggle, and refinement re-runs.

import { useState } from "react";
import { Wand2 } from "lucide-react";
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
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_EMAIL_CONTEXT_TYPES,
  BT_EMAIL_TEMPLATE,
  type BTEmailInput,
  type BTEmailOutputMode,
  type BTEmailResult,
} from "./BTEmail.Prompt";
import { btRunEmail } from "./BTEmail.Server";
import { BTEmailOutput, btStripMarkdown } from "./BTEmail.Output";

const TOOL = btGetTool("email")!;
const KNOWN_VALUES = [
  "draft",
  "audience",
  "tone",
  "length",
  "mustInclude",
  "context",
  "contextType",
  "outputMode",
  "refinement",
];

const EMPTY: BTEmailInput = {
  draft: "",
  audience: "",
  tone: "professional",
  length: "concise",
  mustInclude: "",
  contextType: "none",
  context: "",
  outputMode: "standard",
  plainText: false,
  refinement: "",
};

function btEmailSavePayload(
  result: BTEmailResult,
  plainText: boolean,
): { output: Record<string, unknown> | string; contentType: "text" | "json" } {
  if (result.mode === "standard") {
    return { output: result.text, contentType: "text" };
  }
  if (result.mode === "structured" && plainText) {
    const body = btStripMarkdown(result.body);
    return {
      output: result.subject ? `${result.subject}\n\n${body}` : body,
      contentType: "text",
    };
  }
  return {
    output: result as unknown as Record<string, unknown>,
    contentType: "json",
  };
}

function btEmailTitle(result: BTEmailResult): string | undefined {
  if (result.mode === "structured") return result.subject || undefined;
  if (result.mode === "tones") return result.options[0]?.subject || undefined;
  return undefined;
}

export function BTEmailComponent() {
  const [input, setInput] = useState<BTEmailInput>(EMPTY);
  const [output, setOutput] = useState<BTEmailResult | null>(null);
  const [running, setRunning] = useState(false);
  const [refining, setRefining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_EMAIL_TEMPLATE, KNOWN_VALUES);

  const set = (patch: Partial<BTEmailInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const result = await btRunEmail(input, ctx.context);
      setOutput(result);
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const refine = async () => {
    if (!output || !input.refinement?.trim()) return;
    setRefining(true);
    setError(null);
    try {
      const result = await btRunEmail(input, ctx.context, output);
      setOutput(result);
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRefining(false);
    }
  };

  const save = output ? btEmailSavePayload(output, input.plainText) : null;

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
          <BTField label="Email draft" required>
            <BTTextArea
              value={input.draft}
              onChange={(event) => set({ draft: event.target.value })}
              maxLength={BT_LIMITS.textField}
              className="min-h-48"
              placeholder="Paste the email you want to improve…"
            />
          </BTField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Context type">
              <BTSelect
                value={input.contextType}
                onChange={(event) => set({ contextType: event.target.value })}
                options={BT_EMAIL_CONTEXT_TYPES.map((item) => ({
                  value: item.value,
                  label: item.label,
                }))}
              />
            </BTField>
            <BTField label="Output mode">
              <BTSelect
                value={input.outputMode}
                onChange={(event) =>
                  set({ outputMode: event.target.value as BTEmailOutputMode })
                }
                options={[
                  { value: "standard", label: "Standard (plain AI reply)" },
                  { value: "structured", label: "Structured (final + explanation)" },
                  { value: "tones", label: "Tone options (pick one)" },
                ]}
              />
            </BTField>
          </div>

          {input.contextType !== "none" && (
            <BTField
              label="Context"
              hint="Conversation, background, or the idea behind the email."
            >
              <BTTextArea
                value={input.context}
                onChange={(event) => set({ context: event.target.value })}
                maxLength={BT_LIMITS.textField}
                className="min-h-24"
                placeholder="Paste the thread or describe the situation…"
              />
            </BTField>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Audience">
              <BTTextInput
                value={input.audience}
                onChange={(event) => set({ audience: event.target.value })}
                placeholder="e.g. prospective clients"
              />
            </BTField>
            <BTField label="Tone">
              <BTSelect
                value={input.tone}
                onChange={(event) => set({ tone: event.target.value })}
                options={[
                  { value: "professional", label: "Professional" },
                  { value: "friendly", label: "Friendly" },
                  { value: "direct", label: "Direct" },
                  { value: "persuasive", label: "Persuasive" },
                  { value: "apologetic", label: "Apologetic" },
                  { value: "warm", label: "Warm" },
                ]}
              />
            </BTField>
            <BTField label="Length">
              <BTSelect
                value={input.length}
                onChange={(event) => set({ length: event.target.value })}
                options={[
                  { value: "very short", label: "Very short" },
                  { value: "concise", label: "Concise" },
                  { value: "standard", label: "Standard" },
                  { value: "detailed", label: "Detailed" },
                ]}
              />
            </BTField>
            <BTField label="Must include">
              <BTTextInput
                value={input.mustInclude}
                onChange={(event) => set({ mustInclude: event.target.value })}
                placeholder="Key points, links, or asks"
              />
            </BTField>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-[#5a4630]">
            <input
              type="checkbox"
              checked={input.plainText}
              onChange={(event) => set({ plainText: event.target.checked })}
              className="accent-amber-500"
            />
            Plain text — render and copy without markdown
          </label>

          <BTField
            label="Refinement instructions"
            hint="Applied to the last result instead of starting over."
          >
            <div className="flex flex-col gap-2">
              <BTTextArea
                value={input.refinement ?? ""}
                onChange={(event) => set({ refinement: event.target.value })}
                maxLength={BT_LIMITS.textField}
                className="min-h-20"
                placeholder="e.g. shorten the second paragraph and add a clear ask"
              />
              <div className="flex justify-end">
                <BTButton
                  variant="secondary"
                  onClick={refine}
                  disabled={
                    !output || refining || !input.refinement?.trim()
                  }
                >
                  <Wand2 className={`h-3.5 w-3.5 ${refining ? "animate-pulse" : ""}`} />
                  {refining ? "Refining…" : "Refine result"}
                </BTButton>
              </div>
            </div>
          </BTField>

          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Rewrite email"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        output ? (
          <BTEmailOutput result={output} plainText={input.plainText} />
        ) : (
          <div className="flex min-h-48 items-center justify-center p-6 text-sm text-[#8a7960]">
            Run the tool to see output here.
          </div>
        )
      }
      saveBar={
        output && save ? (
          <BTSaveBar
            tool={TOOL}
            title={btEmailTitle(output)}
            input={input as unknown as Record<string, unknown>}
            output={save.output}
            contentType={save.contentType}
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
          />
        ) : null
      }
    />
  );
}

export default BTEmailComponent;
