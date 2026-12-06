"use client";

// BTEmail.Component.tsx — Email rewriter tool.

import { useState } from "react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTOutputView } from "../../shared/BTOutputView";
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
  BT_EMAIL_TEMPLATE,
  type BTEmailInput,
  type BTEmailOutput,
} from "./BTEmail.Prompt";
import { btRunEmail } from "./BTEmail.Server";

const TOOL = btGetTool("email")!;
const KNOWN_VALUES = ["draft", "audience", "tone", "length", "mustInclude"];

const EMPTY: BTEmailInput = {
  draft: "",
  audience: "",
  tone: "professional",
  length: "concise",
  mustInclude: "",
};

export function BTEmailComponent() {
  const [input, setInput] = useState<BTEmailInput>(EMPTY);
  const [output, setOutput] = useState<BTEmailOutput | null>(null);
  const [running, setRunning] = useState(false);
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
              className="min-h-56"
              placeholder="Paste the email you want to improve…"
            />
          </BTField>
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
        <BTOutputView output={output} contentType="markdown" />
      }
      saveBar={
        output ? (
          <BTSaveBar
            tool={TOOL}
            title={output.subject}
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
        <div className="mt-2 flex flex-wrap gap-2">
          <BTButton
            variant="secondary"
            onClick={() => set({ draft: output.body })}
          >
            Use rewritten body as draft
          </BTButton>
          {output.notes && (
            <span className="text-xs text-[#8a7960]">{output.notes}</span>
          )}
        </div>
      )}
    </BTToolLayout>
  );
}

export default BTEmailComponent;
