"use client";

// BTGamer.Component.tsx — game concept builder.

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
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_GAMER_TEMPLATE,
  type BTGamerInput,
  type BTGamerOutput,
} from "./BTGamer.Prompt";
import { btRunGamer } from "./BTGamer.Server";

const TOOL = btGetTool("gamer")!;
const KNOWN_VALUES = ["genre", "theme", "audience", "constraints", "scope"];

const EMPTY: BTGamerInput = {
  genre: "",
  theme: "",
  audience: "",
  constraints: "",
  scope: "small",
};

export function BTGamerComponent() {
  const [input, setInput] = useState<BTGamerInput>(EMPTY);
  const [output, setOutput] = useState<BTGamerOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_GAMER_TEMPLATE, KNOWN_VALUES);

  const set = (patch: Partial<BTGamerInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunGamer(input, ctx.context));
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Genre">
              <BTTextInput
                value={input.genre}
                onChange={(event) => set({ genre: event.target.value })}
                placeholder="Roguelike, puzzle, sim…"
              />
            </BTField>
            <BTField label="Audience">
              <BTTextInput
                value={input.audience}
                onChange={(event) => set({ audience: event.target.value })}
                placeholder="Casual mobile players, strategy veterans…"
              />
            </BTField>
          </div>
          <BTField label="Theme / pitch" required>
            <BTTextArea
              value={input.theme}
              onChange={(event) => set({ theme: event.target.value })}
              maxLength={BT_LIMITS.textField}
              className="min-h-32"
              placeholder="The fantasy, setting, or hook."
            />
          </BTField>
          <BTField label="Constraints">
            <BTTextArea
              value={input.constraints}
              onChange={(event) => set({ constraints: event.target.value })}
              className="min-h-24"
              placeholder="Team size, engine, budget, platform…"
            />
          </BTField>
          <BTField label="Desired scope">
            <BTSelect
              value={input.scope}
              onChange={(event) => set({ scope: event.target.value })}
              options={[
                { value: "game jam", label: "Game jam" },
                { value: "small", label: "Small indie" },
                { value: "medium", label: "Medium indie" },
                { value: "large", label: "Large" },
              ]}
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Design game"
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
            title={`Game concept: ${input.theme || input.genre}`}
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

export default BTGamerComponent;
