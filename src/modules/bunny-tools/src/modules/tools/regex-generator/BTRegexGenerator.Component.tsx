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
  BT_REGEX_TEMPLATE,
  type BTRegexGeneratorInput,
  type BTRegexGeneratorOutput,
  type BTRegexMode,
} from "./BTRegexGenerator.Prompt";
import { btRunRegexGenerator } from "./BTRegexGenerator.Server";
import { BTRegexGeneratorOutputView } from "./BTRegexGenerator.Output";

const TOOL = btGetTool("regex-generator")!;

const EMPTY: BTRegexGeneratorInput = {
  description: "",
  sampleText: "",
  flavor: "JavaScript",
  mode: "single",
  flags: "g",
};

export function BTRegexGeneratorComponent() {
  const [input, setInput] = useState<BTRegexGeneratorInput>(EMPTY);
  const [output, setOutput] = useState<BTRegexGeneratorOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_REGEX_TEMPLATE, [
    "description",
    "sampleText",
    "flavor",
    "mode",
    "flags",
  ]);

  const set = (patch: Partial<BTRegexGeneratorInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunRegexGenerator(input, ctx.context));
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
          <BTField label="What should the regex match / extract?" required>
            <BTTextArea
              value={input.description}
              onChange={(event) => set({ description: event.target.value })}
              maxLength={BT_LIMITS.textField}
              className="min-h-32"
              placeholder="e.g. Extract ISO dates and log levels from nginx logs"
            />
          </BTField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Target flavor">
              <BTSelect
                value={input.flavor}
                onChange={(event) => set({ flavor: event.target.value })}
                options={["JavaScript", "Python", "PCRE", "Go", "Java"].map((item) => ({
                  value: item,
                  label: item,
                }))}
              />
            </BTField>
            <BTField label="Mode">
              <BTSelect
                value={input.mode}
                onChange={(event) => set({ mode: event.target.value as BTRegexMode })}
                options={[
                  { value: "single", label: "Single regex" },
                  { value: "log-parser", label: "Log parser" },
                  { value: "extraction-rules", label: "Text extraction rules" },
                ]}
              />
            </BTField>
          </div>
          <BTField label="Flags">
            <BTTextInput
              value={input.flags}
              onChange={(event) => set({ flags: event.target.value })}
              placeholder="e.g. g, i, m"
            />
          </BTField>
          <BTField label="Sample text">
            <BTTextArea
              value={input.sampleText}
              onChange={(event) => set({ sampleText: event.target.value })}
              className="min-h-32"
              placeholder="Text to test matches against (also shown in the tester)."
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Generate regex"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        output ? (
          <BTRegexGeneratorOutputView output={output} sampleText={input.sampleText} />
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
            title={`Regex: ${input.description.slice(0, 40)}`}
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

export default BTRegexGeneratorComponent;
