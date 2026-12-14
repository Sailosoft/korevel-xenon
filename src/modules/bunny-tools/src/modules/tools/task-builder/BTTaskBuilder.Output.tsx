"use client";

import { useState } from "react";
import type { BTTaskBuilderOutput } from "./BTTaskBuilder.Prompt";

export interface BTTaskBuilderOutputViewProps {
  output: BTTaskBuilderOutput;
}

export function BTTaskBuilderOutputView({ output }: BTTaskBuilderOutputViewProps) {
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h2 className="text-lg font-bold text-[#2a2118]">{output.title}</h2>
        {output.summary && (
          <p className="mt-1 text-sm text-[#5a4630]">{output.summary}</p>
        )}
      </header>

      {output.assumptions.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-[#7a6547]">
          <span className="font-semibold">Assumptions: </span>
          {output.assumptions.join(" · ")}
        </section>
      )}

      {output.steps.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Steps</h3>
          <ol className="flex flex-col gap-2">
            {output.steps.map((step, index) => (
              <li
                key={`${step.action}-${index}`}
                className="rounded-xl border border-[#ece2d0] bg-white p-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-[#2a2118]">
                    {step.order}. {step.action}
                  </p>
                  <span className="flex gap-1 text-[10px] text-[#8a7960]">
                    {step.owner && <span>{step.owner}</span>}
                    {step.estimate && <span>· {step.estimate}</span>}
                  </span>
                </div>
                {step.details && (
                  <p className="mt-1 text-xs text-[#5a4630]">{step.details}</p>
                )}
                {step.doneWhen && (
                  <p className="mt-1 text-[11px] text-emerald-700">
                    Done when: {step.doneWhen}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {output.checklist.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Checklist</h3>
          <ul className="flex flex-col gap-1">
            {output.checklist.map((item, index) => (
              <li key={`${item}-${index}`}>
                <label className="flex cursor-pointer items-start gap-2 text-sm text-[#5a4630]">
                  <input
                    type="checkbox"
                    checked={Boolean(checked[index])}
                    onChange={(event) =>
                      setChecked((previous) => ({
                        ...previous,
                        [index]: event.target.checked,
                      }))
                    }
                    className="mt-1 accent-amber-500"
                  />
                  <span className={checked[index] ? "line-through opacity-60" : ""}>
                    {item}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}

      {output.definitionOfDone.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">
            Definition of done
          </h3>
          <ul className="flex flex-col gap-1">
            {output.definitionOfDone.map((item, index) => (
              <li key={`${item}-${index}`} className="flex items-start gap-2 text-sm text-[#5a4630]">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-emerald-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {output.risks.length > 0 && (
          <section className="rounded-xl border border-rose-200 bg-rose-50/50 p-3">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-rose-800">
              Risks / blockers
            </h3>
            <ul className="flex flex-col gap-1 text-xs text-rose-700">
              {output.risks.map((item, index) => (
                <li key={`${item}-${index}`}>• {item}</li>
              ))}
            </ul>
          </section>
        )}
        {output.openQuestions.length > 0 && (
          <section className="rounded-xl border border-[#ece2d0] bg-[#fbf7ef] p-3">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#7a6547]">
              Open questions
            </h3>
            <ul className="flex flex-col gap-1 text-xs text-[#5a4630]">
              {output.openQuestions.map((item, index) => (
                <li key={`${item}-${index}`}>• {item}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

export default BTTaskBuilderOutputView;
