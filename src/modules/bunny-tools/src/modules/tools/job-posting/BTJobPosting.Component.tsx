"use client";

// BTJobPosting.Component.tsx — paste/upload a posting and review the analysis.

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTSaveBar } from "../../shared/BTSaveBar";
import { BTField, BTRunButton, BTTextArea } from "../../shared/BTForm";
import {
  BT_JOB_POSTING_TEMPLATE,
  type BTJobPostingInput,
  type BTJobPostingOutput,
} from "./BTJobPosting.Prompt";
import { btRunJobPosting } from "./BTJobPosting.Server";
import { BTJobPostingOutputView } from "./BTJobPosting.Output";

const TOOL = btGetTool("job-posting")!;

const EMPTY: BTJobPostingInput = { posting: "", background: "" };

export function BTJobPostingComponent() {
  const [input, setInput] = useState<BTJobPostingInput>(EMPTY);
  const [output, setOutput] = useState<BTJobPostingOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const ctx = useBTToolContext(TOOL, BT_JOB_POSTING_TEMPLATE, []);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunJobPosting(input, ctx.context));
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
      posting: text.slice(0, BT_LIMITS.heavyTextField),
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
          <div className="flex items-center justify-between">
            <BTField label="Job posting" required>
              <span className="text-[11px] text-[#8a7960]">
                Paste the posting or upload a .txt/.md file.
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
            value={input.posting}
            onChange={(event) =>
              setInput((previous) => ({ ...previous, posting: event.target.value }))
            }
            maxLength={BT_LIMITS.heavyTextField}
            className="min-h-64"
            placeholder="Paste the full job posting…"
          />
          <BTField label="Your background / resume (optional)">
            <BTTextArea
              value={input.background}
              onChange={(event) =>
                setInput((previous) => ({
                  ...previous,
                  background: event.target.value,
                }))
              }
              maxLength={BT_LIMITS.heavyTextField}
              className="min-h-32"
              placeholder="Experience, skills, and achievements to map against the posting."
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Review posting"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        output ? (
          <BTJobPostingOutputView output={output} />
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
            title="Job posting review"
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

export default BTJobPostingComponent;
