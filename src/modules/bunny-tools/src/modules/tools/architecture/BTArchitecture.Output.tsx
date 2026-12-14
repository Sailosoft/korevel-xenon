"use client";

// BTArchitecture.Output.tsx — custom live-result renderer for the Architecture
// Builder: section cards, trade-off rows, and chip groups.

import { useState } from "react";
import { BTSectionList } from "../../shared/BTStructuredView";
import type { BTRunVersion } from "../../../types/BTTypes";
import type { BTArchitectureOutput } from "./BTArchitecture.Prompt";

const CHIP_TONES: Record<string, string> = {
  rose: "bg-rose-50 text-rose-700",
  amber: "bg-amber-100/70 text-[#7a5b1e]",
  emerald: "bg-emerald-50 text-emerald-700",
};

function ChipsGroup({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: keyof typeof CHIP_TONES;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">{title}</h3>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item, index) => (
          <span
            key={`${item}-${index}`}
            className={`rounded-full px-2.5 py-1 text-xs ${CHIP_TONES[tone]}`}
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export interface BTArchitectureOutputViewProps {
  output: BTArchitectureOutput;
}

export function BTArchitectureOutputView({
  output,
}: BTArchitectureOutputViewProps) {
  const sections = output.sections.map((section) => ({
    title: section.title,
    content: section.content,
    contentType: "markdown" as const,
  }));

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-bold text-[#2a2118]">
        {output.title || "Architecture"}
      </h2>

      <BTSectionList sections={sections} />

      {output.tradeoffs.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">
            Trade-offs
          </h3>
          <div className="flex flex-col gap-2">
            {output.tradeoffs.map((item, index) => (
              <div
                key={`${item.tradeoff}-${index}`}
                className="rounded-xl border border-[#ece2d0] bg-white p-3 text-sm"
              >
                <p className="font-medium text-[#2a2118]">{item.tradeoff}</p>
                <p className="mt-1 text-[#5a4630]">
                  <span className="font-semibold text-amber-700">
                    Recommendation:{" "}
                  </span>
                  {item.recommendation}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <ChipsGroup title="Risks" items={output.risks} tone="rose" />
      <ChipsGroup title="Next steps" items={output.nextSteps} tone="emerald" />
      <ChipsGroup
        title="Open questions"
        items={output.openQuestions}
        tone="amber"
      />
    </div>
  );
}

export interface BTArchitectureVersionedOutputProps {
  output: BTArchitectureOutput;
  versions?: BTRunVersion[];
  currentVersionId?: string;
}

export function BTArchitectureVersionedOutput({
  output,
  versions,
  currentVersionId,
}: BTArchitectureVersionedOutputProps) {
  const valid = (versions ?? []).filter(
    (version) => version.output && typeof version.output === "object",
  );
  const [activeId, setActiveId] = useState(currentVersionId ?? valid[0]?.id);
  if (valid.length <= 1) {
    return <BTArchitectureOutputView output={output} />;
  }
  const active =
    valid.find((version) => version.id === activeId) ??
    valid.find((version) => version.id === currentVersionId) ??
    valid[valid.length - 1];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8a7960]">
          Versions
        </span>
        {valid.map((version, index) => (
          <button
            key={version.id}
            type="button"
            onClick={() => setActiveId(version.id)}
            title={version.instruction || version.label}
            className={`max-w-[180px] truncate rounded-full px-2.5 py-1 text-[11px] font-medium ${
              version.id === active.id
                ? "bg-amber-500 text-[#2a2118]"
                : "bg-amber-500/10 text-[#7a6547] hover:bg-amber-500/20"
            }`}
          >
            v{index + 1}: {version.label}
          </button>
        ))}
      </div>
      <BTArchitectureOutputView
        output={active.output as unknown as BTArchitectureOutput}
      />
    </div>
  );
}

export default BTArchitectureOutputView;
