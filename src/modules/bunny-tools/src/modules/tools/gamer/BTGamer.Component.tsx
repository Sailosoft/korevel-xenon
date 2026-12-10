"use client";

// BTGamer.Component.tsx — game concept builder that can generate multiple
// distinct ideas with a custom readable layout.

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
  BTSelect,
  BTTextArea,
} from "../../shared/BTForm";
import {
  BT_GAMER_TEMPLATE,
  type BTGamerInput,
  type BTGamerOutput,
} from "./BTGamer.Prompt";
import { btRunGamer } from "./BTGamer.Server";
import { BTGamerOutputView } from "./BTGamer.Output";

const TOOL = btGetTool("gamer")!;
const KNOWN_VALUES = [
  "genre",
  "theme",
  "audience",
  "constraints",
  "scope",
  "ideaCount",
];

const EMPTY: BTGamerInput = {
  genre: "",
  theme: "",
  audience: "",
  constraints: "",
  scope: "small",
  ideaCount: 1,
};

const GENRE_OPTIONS = [
  "Action",
  "Adventure",
  "RPG",
  "Roguelike",
  "Strategy",
  "Puzzle",
  "Simulation",
  "Platformer",
  "Shooter",
  "Survival",
  "Horror",
  "Metroidvania",
  "Sandbox",
  "Tower Defense",
  "Idle",
  "Rhythm",
  "Racing",
  "Sports",
  "Fighting",
  "MMORPG",
] as const;

const AUDIENCE_OPTIONS = [
  "Kids",
  "Teens",
  "Casual players",
  "Core gamers",
  "Hardcore gamers",
  "Families",
  "Solo players",
  "Competitive players",
  "Co-op players",
  "Mobile players",
  "PC players",
  "Console players",
] as const;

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

  const title =
    output?.ideas[0]?.concept ||
    (input.theme || input.genre ? `Game concept: ${input.theme || input.genre}` : undefined);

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
            <BTField label="Genre" hint="Optional.">
              <BTSelect
                value={input.genre}
                onChange={(event) => set({ genre: event.target.value })}
                options={[
                  { value: "", label: "Select genre" },
                  ...GENRE_OPTIONS.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
              />
            </BTField>
            <BTField label="Audience" hint="Optional.">
              <BTSelect
                value={input.audience}
                onChange={(event) => set({ audience: event.target.value })}
                options={[
                  { value: "", label: "Select audience" },
                  ...AUDIENCE_OPTIONS.map((option) => ({
                    value: option,
                    label: option,
                  })),
                ]}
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
            <BTField
              label="Number of ideas"
            >
              <BTNumberInput
                value={input.ideaCount}
                min={1}
                max={BT_LIMITS.gamerIdeas}
                onChange={(event) =>
                  set({ ideaCount: Number(event.target.value) })
                }
              />
            </BTField>
          </div>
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
      output={
        output ? (
          <BTGamerOutputView output={output} />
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
            title={title}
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
