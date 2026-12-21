"use client";

// BTRoadMap.Component.tsx — phased roadmap generator with a level selector,
// AI-assisted parameters, and a custom output layout.

import { useState } from "react";
import { Wand2 } from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTSaveBar } from "../../shared/BTSaveBar";
import { btSaveRun, btUpdateSavedRun } from "../../library/BTLibrary.Repository";
import {
  BTButton,
  BTField,
  BTRunButton,
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_ROADMAP_TEMPLATE,
  btUpsertRoadmapHabitExplanation,
  type BTRoadMapInput,
  type BTRoadMapOutput,
} from "./BTRoadMap.Prompt";
import { btRunRoadMap, btSuggestRoadmapInputs } from "./BTRoadMap.Server";
import { BTRoadMapOutputView } from "./BTRoadMap.Output";

const TOOL = btGetTool("roadmap")!;
const KNOWN_VALUES = ["idea", "currentLevel", "timeBudget", "targetGoal"];

const LEVELS = ["Beginner", "Intermediate", "Advanced", "Expert"] as const;

const EMPTY: BTRoadMapInput = {
  idea: "",
  currentLevel: "",
  timeBudget: "",
  targetGoal: "",
};

export function BTRoadMapComponent() {
  const [input, setInput] = useState<BTRoadMapInput>(EMPTY);
  const [levelChoice, setLevelChoice] = useState("Beginner");
  const [customLevel, setCustomLevel] = useState("");
  const [output, setOutput] = useState<BTRoadMapOutput | null>(null);
  const [savedRunId, setSavedRunId] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [assisting, setAssisting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_ROADMAP_TEMPLATE, KNOWN_VALUES);

  const effectiveCurrentLevel =
    levelChoice === "custom" ? customLevel : levelChoice;
  const effectiveInput: BTRoadMapInput = {
    ...input,
    currentLevel: effectiveCurrentLevel,
  };

  const set = (patch: Partial<BTRoadMapInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const applySuggestedLevel = (level: string) => {
    const match = LEVELS.find(
      (value) => value.toLowerCase() === level.trim().toLowerCase(),
    );
    if (match) {
      setLevelChoice(match);
      setCustomLevel("");
    } else if (level.trim()) {
      setLevelChoice("custom");
      setCustomLevel(level.trim());
    }
  };

  const assist = async () => {
    if (!input.idea.trim()) {
      setError("Describe the field or idea first so the assistant has context.");
      return;
    }
    const hasValues =
      input.timeBudget.trim() ||
      input.targetGoal.trim() ||
      effectiveCurrentLevel.trim();
    if (
      hasValues &&
      !window.confirm(
        "Overwrite the current time budget, target goal, and level with AI suggestions?",
      )
    ) {
      return;
    }
    setAssisting(true);
    setError(null);
    try {
      const suggestion = await btSuggestRoadmapInputs({
        idea: input.idea,
        currentLevel: effectiveCurrentLevel,
        aiConfig: ctx.context.aiConfig,
        temperature: ctx.context.aiConfig?.temperature,
      });
      setInput((previous) => ({
        ...previous,
        timeBudget: suggestion.timeBudget || previous.timeBudget,
        targetGoal: suggestion.targetGoal || previous.targetGoal,
      }));
      applySuggestedLevel(suggestion.currentLevel);
    } catch (assistError) {
      setError(btErrorMessage(assistError));
    } finally {
      setAssisting(false);
    }
  };

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunRoadMap(effectiveInput, ctx.context));
      setSavedRunId(null);
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const handleHabitGenerated = async (habit: string, content: string) => {
    if (!output) return;
    const nextOutput: BTRoadMapOutput = {
      ...output,
      habitExplanations: btUpsertRoadmapHabitExplanation(
        output.habitExplanations,
        habit,
        content,
      ),
    };
    setOutput(nextOutput);
    const title = `Roadmap: ${input.idea}`;
    try {
      if (savedRunId) {
        await btUpdateSavedRun(savedRunId, {
          title,
          input: effectiveInput as unknown as Record<string, unknown>,
          output: nextOutput as unknown as Record<string, unknown>,
        });
      } else {
        const saved = await btSaveRun({
          toolId: TOOL.id,
          title,
          input: effectiveInput as unknown as Record<string, unknown>,
          output: nextOutput as unknown as Record<string, unknown>,
          contentType: "markdown",
          context: ctx.context,
          agentId: ctx.agentId,
          skillIds: ctx.skillIds,
        });
        setSavedRunId(saved.id);
      }
    } catch (saveError) {
      setError(btErrorMessage(saveError));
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
          <BTField label="Field / idea" required>
            <BTTextArea
              value={input.idea}
              onChange={(event) => set({ idea: event.target.value })}
              maxLength={BT_LIMITS.textField}
              className="min-h-32"
              placeholder="e.g. becoming a backend engineer, learning jazz piano…"
            />
          </BTField>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#5a4630]">
              Parameters
            </span>
            <BTButton
              variant="secondary"
              onClick={assist}
              disabled={assisting || !input.idea.trim()}
            >
              <Wand2 className={`h-3.5 w-3.5 ${assisting ? "animate-pulse" : ""}`} />
              {assisting ? "Thinking…" : "AI assist"}
            </BTButton>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Current level">
              <BTSelect
                value={levelChoice}
                onChange={(event) => setLevelChoice(event.target.value)}
                options={[
                  ...LEVELS.map((level) => ({ value: level, label: level })),
                  { value: "custom", label: "Custom…" },
                ]}
              />
            </BTField>
            {levelChoice === "custom" && (
              <BTField label="Custom level">
                <BTTextInput
                  value={customLevel}
                  onChange={(event) => setCustomLevel(event.target.value)}
                  placeholder="Describe your current level"
                />
              </BTField>
            )}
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
      output={
        output ? (
          <BTRoadMapOutputView
            output={output}
            aiConfig={ctx.context.aiConfig}
            onHabitGenerated={handleHabitGenerated}
          />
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
            title={`Roadmap: ${input.idea}`}
            input={effectiveInput as unknown as Record<string, unknown>}
            output={output as unknown as Record<string, unknown>}
            contentType="markdown"
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
            savedRunId={savedRunId}
            onSaved={(saved) => setSavedRunId(saved.id)}
          />
        ) : null
      }
    />
  );
}

export default BTRoadMapComponent;
