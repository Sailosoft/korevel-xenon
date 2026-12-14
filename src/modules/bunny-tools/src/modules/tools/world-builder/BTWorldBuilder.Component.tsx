"use client";

import { useState } from "react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTSaveBar } from "../../shared/BTSaveBar";
import {
  BTField,
  BTRunButton,
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_WORLD_BUILDER_TEMPLATE,
  type BTWorldBuilderInput,
  type BTWorldBuilderOutput,
} from "./BTWorldBuilder.Prompt";
import { btRunWorldBuilder } from "./BTWorldBuilder.Server";
import { BTWorldBuilderOutputView } from "./BTWorldBuilder.Output";

const TOOL = btGetTool("world-builder")!;

const EMPTY: BTWorldBuilderInput = {
  seed: "",
  genre: "Fantasy",
  tone: "Mythic and grounded",
  scope: "Region or continent",
  focus: "Geography, factions, history, culture, conflicts",
  constraints: "",
};

export function BTWorldBuilderComponent() {
  const [input, setInput] = useState<BTWorldBuilderInput>(EMPTY);
  const [output, setOutput] = useState<BTWorldBuilderOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_WORLD_BUILDER_TEMPLATE, [
    "seed",
    "genre",
    "tone",
    "scope",
    "focus",
    "constraints",
  ]);

  const set = (patch: Partial<BTWorldBuilderInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunWorldBuilder(input, ctx.context));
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
          <BTField label="World seed / name" required>
            <BTTextInput
              value={input.seed}
              onChange={(event) => set({ seed: event.target.value })}
              maxLength={BT_LIMITS.textField}
              placeholder="e.g. The Ashen Archipelago"
            />
          </BTField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Genre">
              <BTSelect
                value={input.genre}
                onChange={(event) => set({ genre: event.target.value })}
                options={[
                  "Fantasy",
                  "Sci-fi",
                  "Steampunk",
                  "Post-apocalyptic",
                  "Mythic / folklore",
                  "Modern occult",
                  "Historical",
                  "Cosmic horror",
                ].map((item) => ({ value: item, label: item }))}
              />
            </BTField>
            <BTField label="Tone">
              <BTTextInput
                value={input.tone}
                onChange={(event) => set({ tone: event.target.value })}
                placeholder="e.g. dark, hopeful, political"
              />
            </BTField>
          </div>
          <BTField label="Scope">
            <BTSelect
              value={input.scope}
              onChange={(event) => set({ scope: event.target.value })}
              options={[
                "Single city",
                "Region or continent",
                "Whole world",
                "Planetary system",
              ].map((item) => ({ value: item, label: item }))}
            />
          </BTField>
          <BTField label="Focus areas">
            <BTTextInput
              value={input.focus}
              onChange={(event) => set({ focus: event.target.value })}
              placeholder="Geography, factions, history, culture, magic/tech…"
            />
          </BTField>
          <BTField label="Constraints / notes">
            <BTTextArea
              value={input.constraints}
              onChange={(event) => set({ constraints: event.target.value })}
              className="min-h-24"
              placeholder="Themes, things to avoid, must-have places or conflicts…"
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Build world"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        output ? (
          <BTWorldBuilderOutputView output={output} />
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
            title={output.worldName || input.seed}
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

export default BTWorldBuilderComponent;
