"use client";

import { BTSectionList } from "../../shared/BTStructuredView";
import type { BTExtractorOutput } from "./BTExtractor.Prompt";

export interface BTExtractorOutputViewProps {
  output: BTExtractorOutput;
}

export function BTExtractorOutputView({ output }: BTExtractorOutputViewProps) {
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h2 className="text-lg font-bold text-[#2a2118]">
          {output.title || "Extraction"}
        </h2>
        {output.overview && (
          <p className="mt-1 whitespace-pre-wrap rounded-xl bg-amber-50 px-3 py-2 text-sm text-[#5a4630]">
            {output.overview}
          </p>
        )}
      </header>

      {output.timeline.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Timeline</h3>
          <ol className="relative flex flex-col gap-3 border-l-2 border-amber-200 pl-5">
            {output.timeline.map((item, index) => (
              <li key={`${item.date}-${index}`} className="relative">
                <span className="absolute -left-[27px] flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-[#2a2118]">
                  {index + 1}
                </span>
                {item.date && (
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                    {item.date}
                  </p>
                )}
                <p className="text-sm text-[#5a4630]">{item.event}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {output.glossary.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">
            Plain-language glossary
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {output.glossary.map((item, index) => (
              <div
                key={`${item.term}-${index}`}
                className="rounded-xl border border-[#ece2d0] bg-white p-3"
              >
                <p className="text-sm font-semibold text-[#2a2118]">{item.term}</p>
                <p className="mt-1 text-xs text-[#5a4630]">{item.explanation}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {output.sections.length > 0 && <BTSectionList sections={output.sections} />}
    </div>
  );
}

export default BTExtractorOutputView;
