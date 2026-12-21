"use client";

// BTJobPosting.Component.tsx — paste/upload a posting and review the analysis.

import { useCallback, useRef, useState } from "react";
import { Link2, Loader2, Upload } from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage, btTruncate } from "../../../btFunctions";
import { btApiHeaders } from "../../../BTSecurity";
import type { BTSavedRun } from "../../../types/BTTypes";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTSaveBar } from "../../shared/BTSaveBar";
import {
  BTButton,
  BTField,
  BTRunButton,
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_JOB_POSTING_TEMPLATE,
  btNormalizeInterviewQuestions,
  type BTJobPostingDifficulty,
  type BTJobPostingInput,
  type BTJobPostingOutput,
} from "./BTJobPosting.Prompt";
import {
  btGenerateInterviewQuestions,
  btRunJobPosting,
} from "./BTJobPosting.Server";
import { BTJobPostingOutputView } from "./BTJobPosting.Output";

const TOOL = btGetTool("job-posting")!;

const EMPTY: BTJobPostingInput = {
  posting: "",
  background: "",
  sourceMode: "content",
  url: "",
};

export function BTJobPostingComponent() {
  const [input, setInput] = useState<BTJobPostingInput>(EMPTY);
  const [output, setOutput] = useState<BTJobPostingOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatingDifficulty, setGeneratingDifficulty] =
    useState<BTJobPostingDifficulty | null>(null);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [savedRunId, setSavedRunId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const ctx = useBTToolContext(TOOL, BT_JOB_POSTING_TEMPLATE, []);

  const loadSavedRun = useCallback((run: BTSavedRun) => {
    const saved = run.input ?? {};
    if (typeof saved.posting !== "string") return;
    setInput({
      posting: saved.posting,
      background: typeof saved.background === "string" ? saved.background : "",
      sourceMode: saved.sourceMode === "url" ? "url" : "content",
      url: typeof saved.url === "string" ? saved.url : "",
    });
  }, []);

  const run = async () => {
    if (!input.posting.trim()) {
      setError(
        input.sourceMode === "url"
          ? "Fetch the content from the URL first, then review the posting."
          : "Paste the job posting or upload a .txt/.md file.",
      );
      return;
    }
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunJobPosting(input, ctx.context));
      setSavedRunId(null);
      setQuestionsError(null);
      setGeneratingDifficulty(null);
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const generateQuestions = async (difficulty: BTJobPostingDifficulty) => {
    if (!output) return;
    setGeneratingDifficulty(difficulty);
    setQuestionsError(null);
    try {
      const questionSet = await btGenerateInterviewQuestions({
        input,
        analysis: output,
        difficulty,
        context: ctx.context,
      });
      setOutput((previous) =>
        previous
          ? {
              ...previous,
              interviewQuestions: {
                ...btNormalizeInterviewQuestions(previous.interviewQuestions),
                [difficulty]: questionSet.questions,
              },
            }
          : previous,
      );
    } catch (questionError) {
      setQuestionsError(btErrorMessage(questionError));
    } finally {
      setGeneratingDifficulty(null);
    }
  };

  const scrapeFromUrl = async () => {
    const url = (input.url ?? "").trim();
    if (!url) {
      setError("Enter an Indeed PH or JobStreet PH job URL first.");
      return;
    }
    setScraping(true);
    setError(null);
    try {
      const response = await fetch("/api/bunny-tools/job-posting/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...btApiHeaders() },
        body: JSON.stringify({ url }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { content?: string; error?: string }
        | null;
      if (!response.ok || !payload?.content) {
        throw new Error(payload?.error || `Scrape failed (${response.status}).`);
      }
      const content = payload.content.slice(0, BT_LIMITS.heavyTextField);
      setInput((previous) => ({ ...previous, posting: content }));
    } catch (scrapeError) {
      setError(btErrorMessage(scrapeError));
    } finally {
      setScraping(false);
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
    <>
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
      onSavedRunSelected={loadSavedRun}
      input={
        <>
          <BTField label="Source">
            <BTSelect
              value={input.sourceMode ?? "content"}
              onChange={(event) =>
                setInput((previous) => ({
                  ...previous,
                  sourceMode: event.target.value as "content" | "url",
                }))
              }
              options={[
                { value: "content", label: "Paste content / upload file" },
                { value: "url", label: "Fetch from URL (Indeed PH / JobStreet PH)" },
              ]}
            />
          </BTField>
          <div className="rounded-xl border border-[#ece2d0] bg-[#fffdf8] p-3">
            <BTField
              label={
                input.sourceMode === "url"
                  ? "Job posting URL"
                  : "Job posting URL (optional)"
              }
              hint="Indeed PH (viewjob or posting pages) or https://ph.jobstreet.com/job/{number}"
            >
              <BTTextInput
                value={input.url ?? ""}
                onChange={(event) =>
                  setInput((previous) => ({ ...previous, url: event.target.value }))
                }
                placeholder="https://ph.indeed.com/viewjob?jk=… or https://ph.jobstreet.com/job/…"
              />
            </BTField>
            {input.sourceMode === "url" && (
              <div className="mt-2 flex justify-end">
                <BTButton
                  variant="secondary"
                  onClick={() => void scrapeFromUrl()}
                  disabled={scraping || !(input.url ?? "").trim()}
                >
                  {scraping ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5" />
                  )}
                  {scraping ? "Fetching…" : "Get content from URL"}
                </BTButton>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between">
            <BTField label="Job posting content" required>
              <span className="text-[11px] text-[#8a7960]">
                Paste the posting, upload a .txt/.md file, or fetch via URL above.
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
          <BTJobPostingOutputView
            output={output}
            sourceUrl={input.url}
            onGenerateQuestions={(difficulty) => void generateQuestions(difficulty)}
            generatingDifficulty={generatingDifficulty}
            questionsError={questionsError}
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
            title={
              output.proposedTitle?.trim() ||
              btTruncate(
                input.posting
                  .split(/\r?\n/)
                  .map((line) => line.trim())
                  .find((line) => line.length > 0) ??
                  input.url?.trim() ??
                  "",
                80,
              ) ||
              "Job posting review"
            }
            input={input as unknown as Record<string, unknown>}
            output={output as unknown as Record<string, unknown>}
            contentType="markdown"
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
            savedRunId={savedRunId}
            onSaved={(run) => setSavedRunId(run.id)}
          />
        ) : null
      }
      />
    </>
  );
}

export default BTJobPostingComponent;
