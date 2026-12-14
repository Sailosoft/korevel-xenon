"use client";

import { useState } from "react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTSaveBar } from "../../shared/BTSaveBar";
import { BTField, BTRunButton, BTTextArea, BTTextInput } from "../../shared/BTForm";
import {
  BT_TASK_BUILDER_TEMPLATE,
  type BTTaskBuilderInput,
  type BTTaskBuilderOutput,
} from "./BTTaskBuilder.Prompt";
import { btRunTaskBuilder } from "./BTTaskBuilder.Server";
import { BTTaskBuilderOutputView } from "./BTTaskBuilder.Output";

const TOOL = btGetTool("task-builder")!;

const EMPTY: BTTaskBuilderInput = {
  inquiry: "",
  context: "",
  constraints: "",
  desiredOutcome: "",
  deadline: "",
};

export function BTTaskBuilderComponent() {
  const [input, setInput] = useState<BTTaskBuilderInput>(EMPTY);
  const [output, setOutput] = useState<BTTaskBuilderOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_TASK_BUILDER_TEMPLATE, [
    "inquiry",
    "context",
    "constraints",
    "desiredOutcome",
    "deadline",
  ]);

  const set = (patch: Partial<BTTaskBuilderInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunTaskBuilder(input, ctx.context));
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
          <BTField label="Inquiry / goal" required>
            <BTTextArea
              value={input.inquiry}
              onChange={(event) => set({ inquiry: event.target.value })}
              maxLength={BT_LIMITS.textField}
              className="min-h-32"
              placeholder="What are you trying to accomplish?"
            />
          </BTField>
          <BTField label="Context">
            <BTTextArea
              value={input.context}
              onChange={(event) => set({ context: event.target.value })}
              className="min-h-24"
              placeholder="Background, current state, stakeholders…"
            />
          </BTField>
          <BTField label="Constraints">
            <BTTextArea
              value={input.constraints}
              onChange={(event) => set({ constraints: event.target.value })}
              className="min-h-20"
              placeholder="Budget, tools, approvals, hard limits…"
            />
          </BTField>
          <BTField label="Desired outcome">
            <BTTextInput
              value={input.desiredOutcome}
              onChange={(event) => set({ desiredOutcome: event.target.value })}
              placeholder="What does success look like?"
            />
          </BTField>
          <BTField label="Deadline / effort">
            <BTTextInput
              value={input.deadline}
              onChange={(event) => set({ deadline: event.target.value })}
              placeholder="e.g. 2 days, 3 hours, by Friday"
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Build task plan"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        output ? (
          <BTTaskBuilderOutputView output={output} />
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
            title={output.title || input.inquiry}
            input={input as unknown as Record<string, unknown>}
            output={output as unknown as Record<string, unknown>}
            contentType="markdown"
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
          />
        ) : null
      }
    />
  );
}

export default BTTaskBuilderComponent;
