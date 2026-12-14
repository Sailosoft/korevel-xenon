"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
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
} from "../../shared/BTForm";
import {
  type BTExtractorInput,
  type BTExtractorModeId,
  type BTExtractorOutput,
} from "./BTExtractor.Prompt";
import { BT_EXTRACTOR_MODES } from "./BTExtractor.Modes";
import { btRunExtractor } from "./BTExtractor.Server";
import { BTExtractorOutputView } from "./BTExtractor.Output";

const TOOL = btGetTool("extractor")!;

const EMPTY: BTExtractorInput = { document: "", mode: "summarizer" };

export function BTExtractorComponent() {
  const [input, setInput] = useState<BTExtractorInput>(EMPTY);
  const [output, setOutput] = useState<BTExtractorOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const ctx = useBTToolContext(TOOL, "", []);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunExtractor(input, ctx.context));
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    if (!/\.(txt|md|markdown)$/i.test(file.name)) {
      setError("Only .txt and .md files are supported.");
      return;
    }
    const text = await file.text();
    setInput((previous) => ({
      ...previous,
      document: text.slice(0, BT_LIMITS.heavyTextField),
    }));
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
          <BTField label="Extraction option">
            <BTSelect
              value={input.mode}
              onChange={(event) =>
                setInput((previous) => ({
                  ...previous,
                  mode: event.target.value as BTExtractorModeId,
                }))
              }
              options={BT_EXTRACTOR_MODES.map((mode) => ({
                value: mode.id,
                label: mode.label,
              }))}
            />
          </BTField>
          <p className="-mt-2 text-[11px] text-[#8a7960]">
            {BT_EXTRACTOR_MODES.find((mode) => mode.id === input.mode)?.description}
          </p>
          <div className="flex items-center justify-between">
            <BTField label="Document" required>
              <span className="text-[11px] text-[#8a7960]">
                Paste text or upload a .txt/.md file.
              </span>
            </BTField>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1.5 rounded-lg border border-[#ece2d0] px-2.5 py-1.5 text-[11px] font-medium text-[#7a6547] hover:bg-amber-50"
            >
              <Upload className="h-3.5 w-3.5" /> Upload
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".txt,.md,.markdown,text/plain,text/markdown"
              className="hidden"
              onChange={(event) => readFile(event.target.files?.[0])}
            />
          </div>
          <BTTextArea
            value={input.document}
            onChange={(event) =>
              setInput((previous) => ({
                ...previous,
                document: event.target.value,
              }))
            }
            maxLength={BT_LIMITS.heavyTextField}
            className="min-h-64"
            placeholder="Paste the document to extract from…"
          />
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Extract"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        output ? (
          <BTExtractorOutputView output={output} />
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
            title={output.title || "Extraction"}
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

export default BTExtractorComponent;
