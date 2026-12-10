"use client";

// BTMusicPoem.Component.tsx — generate or refine lyrics and poems with
// length controls (preset or custom word/sentence/section targets).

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
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_MUSIC_POEM_TEMPLATE,
  btMusicLengthTargets,
  type BTMusicPoemInput,
  type BTMusicPoemLengthPreset,
  type BTMusicPoemOutput,
} from "./BTMusicPoem.Prompt";
import { btRunMusicPoem } from "./BTMusicPoem.Server";
import { BTMusicPoemOutputView } from "./BTMusicPoem.Output";

const TOOL = btGetTool("music-poem")!;
const KNOWN_VALUES = [
  "mode",
  "kind",
  "style",
  "theme",
  "constraints",
  "lengthPreset",
  "wordTarget",
  "sentencesPerSection",
  "sectionCount",
];

const EMPTY: BTMusicPoemInput = {
  mode: "generate",
  kind: "lyrics",
  style: "",
  theme: "",
  existing: "",
  constraints: "",
  lengthPreset: "medium",
  wordTarget: 200,
  sentencesPerSection: 5,
  sectionCount: 4,
};

export function BTMusicPoemComponent() {
  const [input, setInput] = useState<BTMusicPoemInput>(EMPTY);
  const [output, setOutput] = useState<BTMusicPoemOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_MUSIC_POEM_TEMPLATE, KNOWN_VALUES);

  const set = (patch: Partial<BTMusicPoemInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const targets = btMusicLengthTargets(input);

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

          <BTField label="Length preset">
            <BTSelect
              value={input.lengthPreset}
              onChange={(event) =>
                set({
                  lengthPreset: event.target.value as BTMusicPoemLengthPreset,
                })
              }
              options={[
                { value: "small", label: "Small (~90 words)" },
                { value: "medium", label: "Medium (~200 words)" },
                { value: "long", label: "Long (~475 words)" },
                { value: "custom", label: "Custom…" },
              ]}
            />
          </BTField>

          {input.lengthPreset === "custom" ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <BTField label="Words">
                <BTNumberInput
                  value={input.wordTarget}
                  min={20}
                  max={BT_LIMITS.customWordTarget}
                  onChange={(event) =>
                    set({ wordTarget: Number(event.target.value) })
                  }
                />
              </BTField>
              <BTField label="Sentences / section">
                <BTNumberInput
                  value={input.sentencesPerSection}
                  min={1}
                  max={20}
                  onChange={(event) =>
                    set({ sentencesPerSection: Number(event.target.value) })
                  }
                />
              </BTField>
              <BTField label="Sections">
                <BTNumberInput
                  value={input.sectionCount}
                  min={1}
                  max={BT_LIMITS.musicPoemSections}
                  onChange={(event) =>
                    set({ sectionCount: Number(event.target.value) })
                  }
                />
              </BTField>
            </div>
          ) : (
            <p className="text-[11px] text-[#8a7960]">
              About {targets.words} words · {targets.sentencesPerSection}{" "}
              sentences/section · {targets.sectionCount} sections
            </p>
          )}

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
      output={
        output ? (
          <BTMusicPoemOutputView output={output} />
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
    />
  );
}

export default BTMusicPoemComponent;
