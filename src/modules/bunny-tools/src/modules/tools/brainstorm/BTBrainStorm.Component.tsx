"use client";

// BTBrainStorm.Component.tsx — clustered ideation tool.

import { useState } from "react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTSaveBar } from "../../shared/BTSaveBar";
import {
  BTField,
  BTNumberInput,
  BTRunButton,
  BTTextArea,
} from "../../shared/BTForm";
import {
  BT_BRAINSTORM_TEMPLATE,
  type BTBrainStormInput,
  type BTBrainStormOutput,
} from "./BTBrainStorm.Prompt";
import { btRunBrainStorm } from "./BTBrainStorm.Server";
import { BTBrainStormOutputView } from "./BTBrainStorm.Output";

const TOOL = btGetTool("brainstorm")!;
const KNOWN_VALUES = ["topic", "constraints", "ideaCount"];

export function BTBrainStormComponent() {
  const [input, setInput] = useState<BTBrainStormInput>({
    topic: "",
    constraints: "",
    ideaCount: 12,
  });
  const [output, setOutput] = useState<BTBrainStormOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_BRAINSTORM_TEMPLATE, KNOWN_VALUES);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunBrainStorm(input, ctx.context));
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
          <BTField label="Topic / idea" required>
            <BTTextArea
              value={input.topic}
              onChange={(event) =>
                setInput((previous) => ({ ...previous, topic: event.target.value }))
              }
              maxLength={BT_LIMITS.textField}
              className="min-h-40"
              placeholder="What should the brainstorm explore?"
            />
          </BTField>
          <BTField label="Constraints">
            <BTTextArea
              value={input.constraints}
              onChange={(event) =>
                setInput((previous) => ({
                  ...previous,
                  constraints: event.target.value,
                }))
              }
              className="min-h-24"
              placeholder="Budget, time, audience, technologies, hard limits…"
            />
          </BTField>
          <BTField label="Idea count" hint={`Max ${BT_LIMITS.brainstormIdeas}`}>
            <BTNumberInput
              value={input.ideaCount}
              min={3}
              max={BT_LIMITS.brainstormIdeas}
              onChange={(event) =>
                setInput((previous) => ({
                  ...previous,
                  ideaCount: Number(event.target.value),
                }))
              }
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Brainstorm"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        output ? (
          <BTBrainStormOutputView output={output} />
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
            title={input.topic}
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

export default BTBrainStormComponent;
