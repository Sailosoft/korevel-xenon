"use client";

import { Clock, Hash } from "lucide-react";
import { BTSectionList } from "../../shared/BTStructuredView";
import { BTReadAloudButton } from "../../voice/BTVoice.Controls";
import type { BTArticleOutput } from "./BTArticle.Prompt";

function btArticleToSpeechText(output: BTArticleOutput): string {
  const parts: string[] = [];
  if (output.title.trim()) parts.push(output.title.trim());
  if (output.subtitle.trim()) parts.push(output.subtitle.trim());
  for (const section of output.sections) {
    if (section.heading.trim()) parts.push(section.heading.trim());
    if (section.content.trim()) parts.push(section.content.trim());
  }
  return parts.join("\n\n");
}

export interface BTArticleOutputViewProps {
  output: BTArticleOutput;
}

export function BTArticleOutputView({ output }: BTArticleOutputViewProps) {
  return (
    <div className="flex flex-col gap-4">
      <header className="border-b border-[#ece2d0] pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="text-xl font-bold text-[#2a2118]">
            {output.title || "Untitled article"}
          </h2>
          <BTReadAloudButton
            text={btArticleToSpeechText(output)}
            label="Read article aloud"
            showStop
          />
        </div>
        {output.subtitle && (
          <p className="mt-1 text-sm text-[#8a7960]">{output.subtitle}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#8a7960]">
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" /> {output.readingTimeMinutes} min read
          </span>
          <span>· /{output.slug}</span>
        </div>
        {output.metaDescription && (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-[#7a6547]">
            <span className="font-semibold">Meta:</span> {output.metaDescription}
          </p>
        )}
        {output.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {output.tags.map((tag, index) => (
              <span
                key={`${tag}-${index}`}
                className="flex items-center gap-1 rounded-full bg-[#f1e8d8] px-2 py-0.5 text-[10px] text-[#7a6547]"
              >
                <Hash className="h-2.5 w-2.5" />
                {tag}
              </span>
            ))}
          </div>
        )}
      </header>

      <BTSectionList
        sections={output.sections.map((section) => ({
          title: section.heading,
          content: section.content,
          contentType: "markdown" as const,
        }))}
      />
    </div>
  );
}

export default BTArticleOutputView;
