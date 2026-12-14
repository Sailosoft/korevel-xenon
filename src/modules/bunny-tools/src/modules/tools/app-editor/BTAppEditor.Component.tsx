"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Play, RotateCw } from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTSaveBar } from "../../shared/BTSaveBar";
import { BTButton, BTField, BTRunButton, BTTextArea } from "../../shared/BTForm";
import {
  BTVariableCodeEditor,
  type BTCodeLanguage,
} from "../../shared/BTVariableCodeEditor";
import {
  btApplyAppEditorPatches,
  btBuildAppPreviewHtml,
  btBuildEditorExcerpts,
  btFormatEditorExcerptsContext,
  btReconcileAppEditorMeta,
} from "./BTAppEditor.Patch";
import {
  BT_APP_EDITOR_EMPTY_FILES,
  type BTAppEditorFileKey,
  type BTAppEditorFiles,
  type BTAppEditorMeta,
  type BTAppEditorPatch,
  type BTAppEditorUiMeta,
  type BTAppEditorLogicMeta,
} from "./BTAppEditor.Types";
import { btGenerateAppEditor, btRefineAppEditor } from "./BTAppEditor.Server";

const TOOL = btGetTool("app-editor")!;

const TABS: Array<{ key: BTAppEditorFileKey; label: string; language: BTCodeLanguage }> = [
  { key: "ui", label: "UI", language: "text" },
  { key: "css", label: "CSS", language: "css" },
  { key: "logic", label: "Logic", language: "javascript" },
];

export function BTAppEditorComponent() {
  const [buildInstruction, setBuildInstruction] = useState("");
  const [refineInstruction, setRefineInstruction] = useState("");
  const [files, setFiles] = useState<BTAppEditorFiles>(BT_APP_EDITOR_EMPTY_FILES);
  const [meta, setMeta] = useState<BTAppEditorMeta>({ uiMeta: [], logicMeta: [] });
  const [summary, setSummary] = useState("");
  const [hasApp, setHasApp] = useState(false);
  const [tab, setTab] = useState<BTAppEditorFileKey>("ui");
  const [running, setRunning] = useState(false);
  const [refining, setRefining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [patchNote, setPatchNote] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<Array<{ patch: BTAppEditorPatch; reason: string }>>([]);
  const [previewKey, setPreviewKey] = useState(0);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, "", []);

  const reconciledMeta = useMemo(
    () => btReconcileAppEditorMeta(files, meta),
    [files, meta],
  );
  const previewHtml = useMemo(() => btBuildAppPreviewHtml(files), [files]);

  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (event.data && event.data.type === "bt-app-error") {
        setPreviewError(String(event.data.message ?? "Runtime error"));
      }
    };
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, []);

  const generate = async () => {
    setRunning(true);
    setError(null);
    setPatchNote(null);
    setConflicts([]);
    try {
      const result = await btGenerateAppEditor(
        { instruction: buildInstruction },
        ctx.context,
      );
      setFiles(result.files);
      setMeta(result.meta);
      setSummary(result.summary);
      setHasApp(true);
      setPreviewError(null);
      setPreviewKey((value) => value + 1);
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const refine = async () => {
    const instruction = refineInstruction.trim();
    if (!instruction || !hasApp || refining) return;
    setRefining(true);
    setError(null);
    setPatchNote(null);
    setConflicts([]);
    try {
      // Only metadata + targeted line excerpts are sent; the full files stay local.
      const excerpts = btBuildEditorExcerpts(files, instruction, reconciledMeta);
      const excerptContext = btFormatEditorExcerptsContext(excerpts);
      const result = await btRefineAppEditor({
        instruction,
        excerptContext,
        meta: reconciledMeta,
        context: ctx.context,
      });
      const appliedResult = btApplyAppEditorPatches(files, result.patches);
      setFiles(appliedResult.files);
      const nextMeta = result.meta ?? meta;
      const nextReconciled = btReconcileAppEditorMeta(appliedResult.files, nextMeta);
      setMeta(nextReconciled);
      setConflicts(appliedResult.conflicts);
      setPatchNote(
        `${appliedResult.applied.length} patch(es) applied${
          appliedResult.conflicts.length
            ? `, ${appliedResult.conflicts.length} conflict(s) need attention`
            : ""
        }.${result.note ? ` ${result.note}` : ""}`,
      );
      if (appliedResult.applied.length > 0) {
        setPreviewError(null);
        setPreviewKey((value) => value + 1);
      }
      setRefineInstruction("");
    } catch (refineError) {
      setError(btErrorMessage(refineError));
    } finally {
      setRefining(false);
    }
  };

  const active = TABS.find((item) => item.key === tab) ?? TABS[0];

  const output = hasApp
    ? {
        files: files as unknown as Record<string, unknown>,
        meta: reconciledMeta as unknown as Record<string, unknown>,
        summary,
      }
    : null;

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
      onRetry={hasApp ? refine : generate}
      input={
        <>
          <BTField label="App instruction" required>
            <BTTextArea
              value={buildInstruction}
              onChange={(event) => setBuildInstruction(event.target.value)}
              maxLength={BT_LIMITS.textField}
              className="min-h-32"
              placeholder="Build a small app: e.g. a tip splitter with inputs, a result card, and a reset button."
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={generate}
              label="Build app"
              missingVariables={ctx.missingVariables}
            />
          </div>

          <div className="rounded-xl border border-[#ece2d0] bg-[#fffdf8] p-3">
            <BTField label="Refine existing app">
              <BTTextArea
                value={refineInstruction}
                onChange={(event) => setRefineInstruction(event.target.value)}
                disabled={!hasApp}
                className="min-h-20"
                placeholder={
                  hasApp
                    ? "e.g. add a dark mode toggle, validate empty inputs…"
                    : "Build an app first, then refine it with targeted patches."
                }
              />
            </BTField>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[10px] leading-snug text-[#8a7960]">
                Refinement sends only metadata + first/last 10 matching lines per
                file, and applies anchored find/replace patches.
              </span>
              <BTButton onClick={() => void refine()} disabled={!hasApp || refining || !refineInstruction.trim()}>
                {refining ? "Patching…" : "Refine"}
              </BTButton>
            </div>
          </div>

          {patchNote && (
            <p className="flex items-start gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-[11px] text-emerald-800">
              <Check className="mt-0.5 h-3 w-3 flex-shrink-0" /> {patchNote}
            </p>
          )}
          {conflicts.length > 0 && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-800">
              <p className="flex items-center gap-1 font-semibold">
                <AlertTriangle className="h-3 w-3" /> Unapplied patches
              </p>
              <ul className="mt-1 flex flex-col gap-1">
                {conflicts.map((conflict, index) => (
                  <li key={index}>
                    <span className="font-semibold">{conflict.patch.file}:</span>{" "}
                    {conflict.reason} {conflict.patch.reason ? `(${conflict.patch.reason})` : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      }
      output={
        hasApp ? (
          <div className="flex flex-col gap-3">
            {summary && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-[#5a4630]">
                {summary}
              </p>
            )}
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex items-center gap-1.5">
                  {TABS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setTab(item.key)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                        tab === item.key
                          ? "bg-amber-500 text-[#2a2118]"
                          : "bg-amber-500/10 text-[#7a6547] hover:bg-amber-500/20"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                  <span className="ml-auto text-[10px] text-[#8a7960]">
                    {files[active.key].split("\n").length} lines
                  </span>
                </div>
                <BTVariableCodeEditor
                  value={files[active.key]}
                  onChange={(value) => {
                    setFiles((previous) => ({ ...previous, [active.key]: value }));
                    setPreviewError(null);
                  }}
                  language={active.language}
                  height={420}
                />
              </div>
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#5a4630]">Output</span>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewError(null);
                      setPreviewKey((value) => value + 1);
                    }}
                    className="flex items-center gap-1 rounded-lg border border-[#ece2d0] bg-white px-2 py-1 text-[11px] text-[#5a4630] hover:bg-amber-50"
                  >
                    <RotateCw className="h-3 w-3" /> Refresh preview
                  </button>
                </div>
                {previewError && (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700">
                    {previewError}
                  </p>
                )}
                <iframe
                  key={previewKey}
                  title="App preview"
                  sandbox="allow-scripts allow-forms allow-modals"
                  srcDoc={previewHtml}
                  className="h-[420px] w-full rounded-xl border border-[#ece2d0] bg-white"
                />
              </div>
            </div>
            <details className="rounded-xl border border-[#ece2d0] bg-[#fbf7ef] p-2 text-xs text-[#5a4630]">
              <summary className="cursor-pointer font-semibold">Metadata records</summary>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <ul className="flex flex-col gap-0.5">
                  {reconciledMeta.uiMeta.map((item: BTAppEditorUiMeta) => (
                    <li key={item.id}>
                      <code>{item.id}</code> — {item.purpose}
                    </li>
                  ))}
                </ul>
                <ul className="flex flex-col gap-0.5">
                  {reconciledMeta.logicMeta.map((item: BTAppEditorLogicMeta) => (
                    <li key={item.name}>
                      <code>
                        {item.name}({item.parameters})
                      </code>{" "}
                      — {item.purpose}
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          </div>
        ) : (
          <div className="flex min-h-48 flex-col items-center justify-center gap-2 p-6 text-sm text-[#8a7960]">
            <Play className="h-5 w-5 text-amber-500" />
            Describe an app and build it to open the editor and live preview.
          </div>
        )
      }
      saveBar={
        output ? (
          <BTSaveBar
            tool={TOOL}
            title={summary || "App Editor"}
            input={{ instruction: buildInstruction } as Record<string, unknown>}
            output={output}
            contentType="json"
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
          />
        ) : null
      }
    />
  );
}

export default BTAppEditorComponent;
