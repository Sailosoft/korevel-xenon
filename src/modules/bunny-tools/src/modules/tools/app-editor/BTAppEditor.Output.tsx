"use client";

import { useMemo, useState } from "react";
import { BTVariableCodeEditor, type BTCodeLanguage } from "../../shared/BTVariableCodeEditor";
import { BTAppEditorPreview } from "./BTAppEditor.Preview";
import { btReconcileAppEditorMeta } from "./BTAppEditor.Patch";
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
  title?: string;
}

export function BTAppEditorOutputView({
  output,
  title,
}: BTAppEditorOutputViewProps) {
  const [tab, setTab] = useState<BTAppEditorFileKey>("ui");

  const files: BTAppEditorFiles = output.files;
  const meta: BTAppEditorMeta = useMemo(
    () => btReconcileAppEditorMeta(files, output.meta),
    [files, output.meta],
  );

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
        <BTAppEditorPreview
          files={files}
          title={title || output.summary || "App Editor"}
          height={360}
        />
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
