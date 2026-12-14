"use client";

import { useState } from "react";
import type { BTMeetingNotesOutput } from "./BTMeetingNotes.Prompt";

export interface BTMeetingNotesOutputViewProps {
  output: BTMeetingNotesOutput;
  title?: string;
}

export function BTMeetingNotesOutputView({
  output,
  title,
}: BTMeetingNotesOutputViewProps) {
  const [done, setDone] = useState<Record<number, boolean>>({});

  return (
    <div className="flex flex-col gap-4">
      {output.summary && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-[#5a4630]">
          {output.summary}
        </p>
      )}

      {output.actionItems.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Action items</h3>
          <div className="flex flex-col gap-2">
            {output.actionItems.map((item, index) => (
              <div
                key={`${item.task}-${index}`}
                className="rounded-xl border border-[#ece2d0] bg-white p-3"
              >
                <label className="flex cursor-pointer items-start gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(done[index])}
                    onChange={(event) =>
                      setDone((previous) => ({
                        ...previous,
                        [index]: event.target.checked,
                      }))
                    }
                    className="mt-0.5 accent-amber-500"
                  />
                  <span
                    className={`text-sm font-medium text-[#2a2118] ${
                      done[index] ? "line-through opacity-60" : ""
                    }`}
                  >
                    {item.task}
                  </span>
                </label>
                <div className="mt-1.5 flex flex-wrap gap-1.5 pl-6 text-[10px]">
                  {item.owner && (
                    <span className="rounded-full bg-amber-100/70 px-2 py-0.5 text-amber-800">
                      Owner: {item.owner}
                    </span>
                  )}
                  {item.dueDate && (
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700">
                      Due: {item.dueDate}
                    </span>
                  )}
                  {item.priority && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                      Priority: {item.priority}
                    </span>
                  )}
                </div>
                {item.context && (
                  <p className="mt-1 pl-6 text-xs text-[#8a7960]">{item.context}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {output.decisions.length > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Decisions</h3>
            <ul className="flex flex-col gap-1">
              {output.decisions.map((item, index) => (
                <li key={`${item}-${index}`} className="flex items-start gap-2 text-sm text-[#5a4630]">
                  <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-emerald-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {output.openQuestions.length > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Open questions</h3>
            <ul className="flex flex-col gap-1">
              {output.openQuestions.map((item, index) => (
                <li key={`${item}-${index}`} className="flex items-start gap-2 text-sm text-[#5a4630]">
                  <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {output.risks.length > 0 && (
        <section className="rounded-xl border border-rose-200 bg-rose-50/50 p-3">
          <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-rose-800">
            Risks / blockers
          </h3>
          <ul className="flex flex-col gap-1 text-xs text-rose-700">
            {output.risks.map((item, index) => (
              <li key={`${item}-${index}`}>• {item}</li>
            ))}
          </ul>
        </section>
      )}

      {output.followUp && (
        <section className="rounded-xl border border-[#ece2d0] bg-[#fbf7ef] p-3 text-xs text-[#5a4630]">
          <p className="mb-1 font-semibold text-[#2a2118]">
            Follow-up{title ? ` — ${title}` : ""}
          </p>
          <p className="whitespace-pre-wrap">{output.followUp}</p>
        </section>
      )}
    </div>
  );
}

export default BTMeetingNotesOutputView;
