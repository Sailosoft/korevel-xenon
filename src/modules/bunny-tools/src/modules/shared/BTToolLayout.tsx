"use client";

// BTToolLayout — shared two-column tool page frame.
//
// Inputs on the left, output on the right; stacks on mobile. The context bar
// and run/save toolbar are supplied by each tool so the layout stays generic.
//
// The layout also owns the saved-output provider: the context bar renders the
// saved-outputs menu inside it, and selecting a saved run swaps the Output pane
// to that tool's custom layout until the user returns to the live result.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { BookMarked, Download, Trash2, X } from "lucide-react";
import type { BTSavedRun, BTToolMeta } from "../../types/BTTypes";
import { BT_TOOL_CATEGORY_LABELS } from "../catalog/BTCatalog.tools";
import { btErrorMessage } from "../../btFunctions";
import {
  btDownloadText,
  btExportFilename,
  btExportFormat,
  btOutputToText,
} from "../../btFunctions.export";
import { btDeleteSavedRun } from "../library/BTLibrary.Repository";
import {
  BTSavedOutputProvider,
  useBTSavedOutput,
} from "./BTSavedOutput.Context";
import { BTSavedOutputView } from "./BTSavedOutputView";

export interface BTToolLayoutProps {
  tool: BTToolMeta;
  contextBar?: ReactNode;
  input: ReactNode;
  output: ReactNode;
  toolbar?: ReactNode;
  saveBar?: ReactNode;
  error?: string | null;
  onDismissError?: () => void;
  onRetry?: () => void;
  onSavedRunSelected?: (run: BTSavedRun) => void;
  children?: ReactNode;
}

export function BTToolLayout(props: BTToolLayoutProps) {
  return (
    <BTSavedOutputProvider toolId={props.tool.id}>
      <BTToolLayoutContent {...props} />
    </BTSavedOutputProvider>
  );
}

function BTToolLayoutContent({
  tool,
  contextBar,
  input,
  output,
  toolbar,
  saveBar,
  error,
  onDismissError,
  onRetry,
  onSavedRunSelected,
  children,
}: BTToolLayoutProps) {
  const saved = useBTSavedOutput();
  const selectedRun = saved?.selectedRun ?? null;
  const [savedError, setSavedError] = useState<string | null>(null);
  const onSavedRunSelectedRef = useRef(onSavedRunSelected);
  const Icon = tool.icon;

  useEffect(() => {
    onSavedRunSelectedRef.current = onSavedRunSelected;
  }, [onSavedRunSelected]);

  useEffect(() => {
    if (selectedRun) onSavedRunSelectedRef.current?.(selectedRun);
  }, [selectedRun]);

  const exportSaved = () => {
    if (!selectedRun) return;
    const { mime } = btExportFormat(selectedRun.contentType);
    btDownloadText(
      btExportFilename(selectedRun.title, selectedRun.contentType),
      btOutputToText(selectedRun.output, selectedRun.contentType),
      mime,
    );
  };

  const deleteSaved = async () => {
    if (!selectedRun) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete "${selectedRun.title}"?`)
    ) {
      return;
    }
    try {
      await btDeleteSavedRun(selectedRun.id);
      saved?.clearRun();
    } catch (deleteError) {
      setSavedError(btErrorMessage(deleteError));
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${tool.accent} text-[#2a2118] shadow-sm`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-[#2a2118]">
                {tool.shortName}
              </h1>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                {tool.mode.replace("-", " ")}
              </span>
              <span className="rounded-full bg-[#f1e8d8] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#7a6547]">
                {BT_TOOL_CATEGORY_LABELS[tool.category]}
              </span>
            </div>
            <p className="mt-1 max-w-2xl text-sm text-[#8a7960]">
              {tool.description}
            </p>
          </div>
        </div>
      </header>

      {contextBar}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <div className="flex items-center gap-2">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-500"
              >
                Retry
              </button>
            )}
            {onDismissError && (
              <button
                type="button"
                onClick={onDismissError}
                className="text-xs text-rose-600 underline"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section className="bt-card flex min-w-0 flex-col">
          <div className="bt-card-header text-sm">Input</div>
          <div className="bt-card-body flex flex-1 flex-col gap-4">{input}</div>
        </section>

        <section className="bt-card flex min-w-0 flex-col">
          <div className="bt-card-header flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2">
              <span>Output</span>
              {selectedRun && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                  Saved · {selectedRun.contentType}
                </span>
              )}
            </div>
            {!selectedRun && saveBar}
          </div>
          <div className="bt-card-body flex flex-1 flex-col gap-3">
            {selectedRun ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <BookMarked className="h-4 w-4 flex-shrink-0 text-amber-600" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#2a2118]">
                        Viewing saved output
                      </p>
                      <p className="truncate text-[11px] text-[#8a7960]">
                        {selectedRun.title} ·{" "}
                        {new Date(selectedRun.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={exportSaved}
                      className="flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5a4630] transition-colors hover:bg-amber-50"
                    >
                      <Download className="h-3.5 w-3.5" /> Export
                    </button>
                    <button
                      type="button"
                      onClick={deleteSaved}
                      className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSavedError(null);
                        saved?.clearRun();
                      }}
                      className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-medium text-[#2a2118] transition-colors hover:bg-amber-400"
                    >
                      <X className="h-3.5 w-3.5" /> Back to current
                    </button>
                  </div>
                </div>

                {savedError && (
                  <p className="text-[11px] text-rose-600">{savedError}</p>
                )}

                <div className="min-h-48 flex-1 overflow-auto">
                  <BTSavedOutputView run={selectedRun} />
                </div>
              </>
            ) : (
              <>
                {toolbar}
                <div className="min-h-48 flex-1 overflow-auto">{output}</div>
              </>
            )}
          </div>
        </section>
      </div>

      {children}
    </div>
  );
}

export default BTToolLayout;
