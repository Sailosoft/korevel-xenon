"use client";

// BTRoadMap.Component.tsx — phased roadmap generator.

import { useState } from "react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTOutputView } from "../../shared/BTOutputView";
import { BTSaveBar } from "../../shared/BTSaveBar";
import {
  BTField,
  BTRunButton,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_ROADMAP_TEMPLATE,
  type BTRoadMapInput,
  type BTRoadMapOutput,
} from "./BTRoadMap.Prompt";
import { btRunRoadMap } from "./BTRoadMap.Server";

const TOOL = btGetTool("roadmap")!;
const KNOWN_VALUES = ["idea", "currentLevel", "timeBudget", "targetGoal"];

const EMPTY: BTRoadMapInput = {
  idea: "",
  currentLevel: "",
  timeBudget: "",
  targetGoal: "",
};

export function BTRoadMapComponent() {
  const [input, setInput] = useState<BTRoadMapInput>(EMPTY);
  const [output, setOutput] = useState<BTRoadMapOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_ROADMAP_TEMPLATE, KNOWN_VALUES);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunRoadMap(input, ctx.context));
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const set = (patch: Partial<BTRoadMapInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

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
          <BTField label="Field / idea" required>
            <BTTextArea
              value={input.idea}
              onChange={(event) => set({ idea: event.target.value })}
              maxLength={BT_LIMITS.textField}
              className="min-h-32"
              placeholder="e.g. becoming a backend engineer, learning jazz piano…"
            />
          </BTField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Current level">
              <BTTextInput
                value={input.currentLevel}
                onChange={(event) => set({ currentLevel: event.target.value })}
                placeholder="Beginner, some Python…"
              />
            </BTField>
            <BTField label="Time budget">
              <BTTextInput
                value={input.timeBudget}
                onChange={(event) => set({ timeBudget: event.target.value })}
                placeholder="6 hours/week for 6 months"
              />
            </BTField>
          </div>
          <BTField label="Target goal" required>
            <BTTextInput
              value={input.targetGoal}
              onChange={(event) => set({ targetGoal: event.target.value })}
              placeholder="Land a junior backend role"
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Build roadmap"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={<BTOutputView output={output} contentType="markdown" />}
      saveBar={
        output ? (
          <BTSaveBar
            tool={TOOL}
            title={`Roadmap: ${input.idea}`}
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

export default BTRoadMapComponent;
