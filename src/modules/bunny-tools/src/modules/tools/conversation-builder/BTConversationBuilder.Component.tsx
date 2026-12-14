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
  BTNumberInput,
  BTRunButton,
  BTSelect,
  BTSlider,
  BTTextArea,
} from "../../shared/BTForm";
import {
  BT_CONVERSATION_BUILDER_TEMPLATE,
  type BTConversationBuilderInput,
  type BTConversationBuilderOutput,
} from "./BTConversationBuilder.Prompt";
import { btRunConversationBuilder } from "./BTConversationBuilder.Server";
import { BTConversationBuilderOutputView } from "./BTConversationBuilder.Output";

const TOOL = btGetTool("conversation-builder")!;

const PRESET_TURNS: Record<BTConversationBuilderInput["lengthPreset"], number> = {
  short: 6,
  medium: 14,
  long: 24,
  custom: 14,
};

const EMPTY: BTConversationBuilderInput = {
  people: 2,
  topic: "",
  tone: "Natural / casual",
  lengthPreset: "medium",
  turns: 14,
  context: "",
};

export function BTConversationBuilderComponent() {
  const [input, setInput] = useState<BTConversationBuilderInput>(EMPTY);
  const [output, setOutput] = useState<BTConversationBuilderOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_CONVERSATION_BUILDER_TEMPLATE, [
    "people",
    "topic",
    "tone",
    "lengthPreset",
    "turns",
    "context",
  ]);

  const set = (patch: Partial<BTConversationBuilderInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunConversationBuilder(input, ctx.context));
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
          <BTField label="People" hint="How many people are in the conversation?">
            <BTSlider
              value={input.people}
              min={2}
              max={8}
              onChange={(event) => set({ people: Number(event.target.value) })}
            />
          </BTField>
          <BTField label="Topic" required>
            <BTTextArea
              value={input.topic}
              onChange={(event) => set({ topic: event.target.value })}
              maxLength={BT_LIMITS.textField}
              className="min-h-28"
              placeholder="What are they discussing?"
            />
          </BTField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Tone">
              <BTSelect
                value={input.tone}
                onChange={(event) => set({ tone: event.target.value })}
                options={[
                  "Natural / casual",
                  "Professional",
                  "Friendly",
                  "Tense",
                  "Humorous",
                  "Academic",
                  "Inspiring",
                ].map((item) => ({ value: item, label: item }))}
              />
            </BTField>
            <BTField label="Conversation length">
              <BTSelect
                value={input.lengthPreset}
                onChange={(event) => {
                  const preset = event.target.value as BTConversationBuilderInput["lengthPreset"];
                  set({
                    lengthPreset: preset,
                    turns: preset === "custom" ? input.turns : PRESET_TURNS[preset],
                  });
                }}
                options={[
                  { value: "short", label: "Short (~6 messages)" },
                  { value: "medium", label: "Medium (~14 messages)" },
                  { value: "long", label: "Long (~24 messages)" },
                  { value: "custom", label: "Custom message count" },
                ]}
              />
            </BTField>
          </div>
          <BTField label="Message count" hint={`Max ${BT_LIMITS.conversationTurns}`}>
            <BTNumberInput
              value={input.turns}
              min={3}
              max={BT_LIMITS.conversationTurns}
              disabled={input.lengthPreset !== "custom"}
              onChange={(event) => set({ turns: Number(event.target.value) })}
            />
          </BTField>
          <BTField label="Setting / objective / participant hints">
            <BTTextArea
              value={input.context}
              onChange={(event) => set({ context: event.target.value })}
              className="min-h-20"
              placeholder="Where it happens, what they want, who they are…"
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Build conversation"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        output ? (
          <BTConversationBuilderOutputView output={output} />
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
            title={input.topic || "Conversation"}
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

export default BTConversationBuilderComponent;
