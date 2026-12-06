"use client";

// BTMusicPoem.Component.tsx — generate or refine lyrics and poems.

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
  BT_MUSIC_POEM_TEMPLATE,
  type BTMusicPoemInput,
  type BTMusicPoemOutput,
} from "./BTMusicPoem.Prompt";
import { btRunMusicPoem } from "./BTMusicPoem.Server";

const TOOL = btGetTool("music-poem")!;
const KNOWN_VALUES = ["mode", "kind", "style", "theme", "constraints"];

const EMPTY: BTMusicPoemInput = {
  mode: "generate",
  kind: "lyrics",
  style: "",
  theme: "",
  existing: "",
  constraints: "",
};

export function BTMusicPoemComponent() {
  const [input, setInput] = useState<BTMusicPoemInput>(EMPTY);
  const [output, setOutput] = useState<BTMusicPoemOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_MUSIC_POEM_TEMPLATE, KNOWN_VALUES);

  const set = (patch: Partial<BTMusicPoemInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunMusicPoem(input, ctx.context));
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
            <BTField label="Mode">
              <BTSelect
                value={input.mode}
                onChange={(event) => set({ mode: event.target.value })}
                options={[
                  { value: "generate", label: "Generate new" },
                  { value: "refine", label: "Refine existing" },
                ]}
              />
            </BTField>
            <BTField label="Kind">
              <BTSelect
                value={input.kind}
                onChange={(event) => set({ kind: event.target.value })}
                options={[
                  { value: "lyrics", label: "Lyrics" },
                  { value: "poem", label: "Poem" },
                ]}
              />
            </BTField>
          </div>
          <BTField label="Style">
            <BTTextInput
              value={input.style}
              onChange={(event) => set({ style: event.target.value })}
              placeholder="e.g. indie folk, spoken word, sonnet"
            />
          </BTField>
          <BTField label="Theme" required={input.mode !== "refine"}>
            <BTTextArea
              value={input.theme}
              onChange={(event) => set({ theme: event.target.value })}
              maxLength={BT_LIMITS.textField}
              className="min-h-24"
              placeholder="What should the piece be about?"
            />
          </BTField>
          <BTField label="Existing text" hint="Used in refine mode.">
            <BTTextArea
              value={input.existing}
              onChange={(event) => set({ existing: event.target.value })}
              maxLength={BT_LIMITS.textField}
              className="min-h-32"
              placeholder="Paste the lyrics or poem you want to refine."
            />
          </BTField>
          <BTField label="Constraints">
            <BTTextInput
              value={input.constraints}
              onChange={(event) => set({ constraints: event.target.value })}
              placeholder="Length, rhyme scheme, language, explicit content limits…"
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label={input.mode === "refine" ? "Refine" : "Write"}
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
            title={output.title}
            input={input as unknown as Record<string, unknown>}
            output={output as unknown as Record<string, unknown>}
            contentType="markdown"
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
          />
        ) : null
      }
    >
      {output?.changeNotes ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-[#7a6547]">
          <strong>Change notes:</strong> {output.changeNotes}
        </p>
      ) : null}
    </BTToolLayout>
  );
}

export default BTMusicPoemComponent;
