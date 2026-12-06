"use client";

// BTToolLayout — shared two-column tool page frame.
//
// Inputs on the left, output on the right; stacks on mobile. The context bar
// and run/save toolbar are supplied by each tool so the layout stays generic.

import type { ReactNode } from "react";
import type { BTToolMeta } from "../../types/BTTypes";
import { BT_TOOL_CATEGORY_LABELS } from "../catalog/BTCatalog.tools";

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
  children?: ReactNode;
}

export function BTToolLayout({
  tool,
  contextBar,
  input,
  output,
  toolbar,
  saveBar,
  error,
  onDismissError,
  onRetry,
  children,
}: BTToolLayoutProps) {
  const Icon = tool.icon;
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
          <div className="bt-card-header flex items-center justify-between text-sm">
            <span>Output</span>
          </div>
          <div className="bt-card-body flex flex-1 flex-col gap-3">
            {toolbar}
            <div className="min-h-48 flex-1 overflow-auto">{output}</div>
            {saveBar}
          </div>
        </section>
      </div>

      {children}
    </div>
  );
}

export default BTToolLayout;
