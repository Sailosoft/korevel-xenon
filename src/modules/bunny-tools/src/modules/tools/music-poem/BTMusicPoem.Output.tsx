"use client";

// BTMusicPoem.Output.tsx — custom live-result renderer for lyrics/poems.
// `BTSavedOutputView` reuses it for saved runs.

import { BTInlineCopyButton } from "../../shared/BTStructuredView";
import { BTReadAloudButton } from "../../voice/BTVoice.Controls";
import type { BTMusicPoemOutput } from "./BTMusicPoem.Prompt";

function btPieceToText(output: BTMusicPoemOutput): string {
  const parts: string[] = [];
  if (output.title.trim()) parts.push(output.title.trim());
  for (const section of output.sections) {
    const content = section.content.trim();
    if (!content) continue;
    parts.push(`${section.label}\n${content}`);
  }
  return parts.join("\n\n");
}

export interface BTMusicPoemOutputViewProps {
  output: BTMusicPoemOutput;
}

export function BTMusicPoemOutputView({ output }: BTMusicPoemOutputViewProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-lg font-bold text-[#2a2118]">
          {output.title || "Untitled"}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <BTReadAloudButton
            text={btPieceToText(output)}
            label="Read aloud"
            showStop
          />
          <BTInlineCopyButton text={btPieceToText(output)} label="Copy piece" />
        </div>
      </div>

      {output.sections.length === 0 ? (
        <p className="text-sm text-[#8a7960]">No sections returned.</p>
      ) : (
        output.sections.map((section, index) => (
          <div
            key={`${section.label}-${index}`}
            className="rounded-xl border border-[#ece2d0] bg-white p-4"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
              {section.label}
            </p>
            <div className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#2a2118]">
              {section.content}
            </div>
          </div>
        ))
      )}

      {output.changeNotes && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-[#7a6547]">
          <strong>Change notes:</strong> {output.changeNotes}
        </p>
      )}
    </div>
  );
}

export default BTMusicPoemOutputView;
