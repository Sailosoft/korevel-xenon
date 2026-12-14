"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCw } from "lucide-react";
import { BTVariableCodeEditor, type BTCodeLanguage } from "../../shared/BTVariableCodeEditor";
import { btBuildAppPreviewHtml, btReconcileAppEditorMeta } from "./BTAppEditor.Patch";
import type {
  BTAppEditorFileKey,
  BTAppEditorFiles,
  BTAppEditorMeta,
  BTAppEditorOutput,
} from "./BTAppEditor.Types";

const TABS: Array<{ key: BTAppEditorFileKey; label: string; language: BTCodeLanguage }> = [
  { key: "ui", label: "UI", language: "text" },
  { key: "css", label: "CSS", language: "css" },
  { key: "logic", label: "Logic", language: "javascript" },
];

export interface BTAppEditorOutputViewProps {
  output: BTAppEditorOutput;
}

export function BTAppEditorOutputView({ output }: BTAppEditorOutputViewProps) {
  const [tab, setTab] = useState<BTAppEditorFileKey>("ui");
  const [previewKey, setPreviewKey] = useState(0);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const files: BTAppEditorFiles = output.files;
  const meta: BTAppEditorMeta = useMemo(
    () => btReconcileAppEditorMeta(files, output.meta),
    [files, output.meta],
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

  const active = TABS.find((item) => item.key === tab) ?? TABS[0];

  return (
    <div className="flex flex-col gap-3">
      {output.summary && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-[#5a4630]">
          {output.summary}
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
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
          </div>
          <BTVariableCodeEditor
            value={files[active.key]}
            language={active.language}
            readOnly
            height={360}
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
              <RotateCw className="h-3 w-3" /> Refresh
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
            className="h-[360px] w-full rounded-xl border border-[#ece2d0] bg-white"
          />
        </div>
      </div>
      <details className="rounded-xl border border-[#ece2d0] bg-[#fbf7ef] p-2 text-xs text-[#5a4630]">
        <summary className="cursor-pointer font-semibold">Metadata records</summary>
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#8a7960]">
              UI metadata
            </p>
            <ul className="flex flex-col gap-0.5">
              {meta.uiMeta.map((item) => (
                <li key={item.id}>
                  <code>{item.id}</code> — {item.purpose}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#8a7960]">
              Logic metadata
            </p>
            <ul className="flex flex-col gap-0.5">
              {meta.logicMeta.map((item) => (
                <li key={item.name}>
                  <code>
                    {item.name}({item.parameters})
                  </code>{" "}
                  — {item.purpose}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </details>
    </div>
  );
}

export default BTAppEditorOutputView;
