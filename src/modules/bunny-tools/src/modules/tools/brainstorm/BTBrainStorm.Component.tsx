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
  BTRunButton,
  BTSelect,
  BTSlider,
  BTTextArea,
} from "../../shared/BTForm";
import {
  BT_BRAINSTORM_MODES,
  BT_BRAINSTORM_TEMPLATE,
  type BTBrainStormInput,
  type BTBrainStormMode,
  type BTBrainStormOutput,
} from "./BTBrainStorm.Prompt";
import {
  btExpandBrainStormIdea,
  btRunBrainStorm,
} from "./BTBrainStorm.Server";
import {
  BTBrainStormOutputView,
  type BTBrainStormExpansionTarget,
} from "./BTBrainStorm.Output";

const TOOL = btGetTool("brainstorm")!;
const KNOWN_VALUES = ["topic", "constraints", "ideaCount"];

export function BTBrainStormComponent() {
  const [input, setInput] = useState<BTBrainStormInput>({
    topic: "",
    constraints: "",
    ideaCount: 12,
    mode: "divergent",
    steeringNotes: "",
    previousIdeas: "",
  });
  const [output, setOutput] = useState<BTBrainStormOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_BRAINSTORM_TEMPLATE, KNOWN_VALUES);

  const summarizeOutput = (result: BTBrainStormOutput): string =>
    JSON.stringify(result).slice(0, 6000);

  const runWith = async (override?: Partial<BTBrainStormInput>) => {
    setRunning(true);
    setError(null);
    try {
      const nextInput = { ...input, ...override };
      setOutput(await btRunBrainStorm(nextInput, ctx.context));
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const run = () => void runWith();

  const followUp = (prompt: string) => {
    const previousIdeas = output ? summarizeOutput(output) : "";
    setInput((previous) => ({
      ...previous,
      steeringNotes: prompt,
      previousIdeas,
    }));
    void runWith({ steeringNotes: prompt, previousIdeas });
  };

  const expandIdea = async (
    target: BTBrainStormExpansionTarget,
  ): Promise<string> => {
    const text = await btExpandBrainStormIdea({
      topic: input.topic,
      constraints: input.constraints,
      clusterTheme: target.clusterTheme,
      idea: target.idea,
      rationale: target.rationale,
      aiConfig: ctx.context.aiConfig,
      temperature: ctx.context.aiConfig?.temperature,
    });
    setOutput((previous) => {
      if (!previous) return previous;
      if (target.kind === "wildcard") {
        if (target.ideaIndex === undefined) return previous;
        return {
          ...previous,
          wildcards: previous.wildcards.map((wildcard, index) =>
            index === target.ideaIndex
              ? { ...wildcard, expansion: text }
              : wildcard,
          ),
        };
      }
      if (target.clusterIndex === undefined || target.ideaIndex === undefined) {
        return previous;
      }
      return {
        ...previous,
        themeClusters: previous.themeClusters.map((cluster, clusterIndex) =>
          clusterIndex === target.clusterIndex
            ? {
                ...cluster,
                ideas: cluster.ideas.map((idea, ideaIndex) =>
                  ideaIndex === target.ideaIndex
                    ? { ...idea, expansion: text }
                    : idea,
                ),
              }
            : cluster,
        ),
      };
    });
    return text;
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Session mode">
              <BTSelect
                value={input.mode ?? "divergent"}
                onChange={(event) =>
                  setInput((previous) => ({
                    ...previous,
                    mode: event.target.value as BTBrainStormMode,
                  }))
                }
                options={BT_BRAINSTORM_MODES.map((mode) => ({
                  value: mode.value,
                  label: mode.label,
                }))}
              />
            </BTField>
            <BTField label="Idea count" hint={`Max ${BT_LIMITS.brainstormIdeas}`}>
              <BTSlider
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
          </div>
          <BTField label="Steering notes / focus" hint="Optional: steer a follow-up or iteration.">
            <BTTextArea
              value={input.steeringNotes ?? ""}
              onChange={(event) =>
                setInput((previous) => ({
                  ...previous,
                  steeringNotes: event.target.value,
                }))
              }
              className="min-h-20"
              placeholder='e.g. "Double down on Cluster 2" or "Exclude anything needing approvals"'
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
          <BTBrainStormOutputView
            output={output}
            onFollowUp={followUp}
            onExpandIdea={expandIdea}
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
