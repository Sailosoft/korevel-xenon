"use client";

// BTMentalModel.Component.tsx — decision stress-test tool.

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
  BT_MENTAL_MODEL_TEMPLATE,
  type BTMentalModelInput,
  type BTMentalModelOutput,
} from "./BTMentalModel.Prompt";
import { btRunMentalModel } from "./BTMentalModel.Server";

const TOOL = btGetTool("mental-model")!;
const KNOWN_VALUES = ["decision", "context", "options", "constraints"];

const EMPTY: BTMentalModelInput = {
  decision: "",
  context: "",
  options: "",
  constraints: "",
};

export function BTMentalModelComponent() {
  const [input, setInput] = useState<BTMentalModelInput>(EMPTY);
  const [output, setOutput] = useState<BTMentalModelOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_MENTAL_MODEL_TEMPLATE, KNOWN_VALUES);

  const set = (patch: Partial<BTMentalModelInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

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
              className="min-h-32"
              placeholder="What are you deciding?"
            />
          </BTField>
          <BTField label="Context">
            <BTTextArea
              value={input.context}
              onChange={(event) => set({ context: event.target.value })}
              className="min-h-32"
              placeholder="Background, stakes, people involved, timeline…"
            />
          </BTField>
          <BTField label="Options">
            <BTTextArea
              value={input.options}
              onChange={(event) => set({ options: event.target.value })}
              className="min-h-24"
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
      output={<BTOutputView output={output} contentType="markdown" />}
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
    />
  );
}

export default BTMentalModelComponent;
