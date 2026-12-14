"use client";

import { AlertTriangle, Search, Stethoscope } from "lucide-react";
import type {
  BTDoctorFinding,
  BTDoctorOutput,
  BTDoctorQuestionAnswer,
} from "./BTDoctor.Prompt";
import { BTDoctorQuestionAnswerView } from "./BTDoctor.QuestionAnswer";

export interface BTDoctorOutputViewProps {
  output: BTDoctorOutput;
  onSearch: (query: string) => void;
  onAskQuestion?: (question: string) => Promise<BTDoctorQuestionAnswer>;
}

function urgencyTone(urgency: string): string {
  if (/emergency|immediate|911|urgent|severe/i.test(urgency)) {
    return "border-rose-200 bg-rose-50 text-rose-800";
  }
  if (/soon|prompt|days|week/i.test(urgency)) {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  return "border-emerald-200 bg-emerald-50 text-emerald-800";
}

function keywordsFor(finding: BTDoctorFinding): string[] {
  const keywords = Array.isArray(finding.keywords)
    ? finding.keywords
        .map((keyword) => keyword.trim())
        .filter((keyword) => keyword.length > 0)
    : [];
  if (keywords.length > 0) return keywords;
  const title = typeof finding.title === "string" ? finding.title.trim() : "";
  return title ? [title] : [];
}

export function BTDoctorOutputView({
  output,
  onSearch,
  onAskQuestion,
}: BTDoctorOutputViewProps) {
  const findings = Array.isArray(output.findings) ? output.findings : [];
  const considerations = Array.isArray(output.considerations)
    ? output.considerations
    : [];
  const possibleConditions = Array.isArray(output.possibleConditions)
    ? output.possibleConditions
    : [];
  const searchTerms = Array.isArray(output.searchTerms) ? output.searchTerms : [];

  return (
    <div className="flex flex-col gap-4">
      {output.summary && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-[#5a4630]">
          {output.summary}
        </p>
      )}

      {output.urgency && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${urgencyTone(output.urgency)}`}
        >
          <Stethoscope className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
          <span>
            <span className="font-semibold">Urgency:</span> {output.urgency}
          </span>
        </div>
      )}

      {Array.isArray(output.redFlags) && output.redFlags.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-800">
            <AlertTriangle className="h-3.5 w-3.5" />
            Red flags — seek urgent care if present
          </div>
          <ul className="mt-1.5 flex flex-col gap-1 text-sm text-rose-700">
            {output.redFlags.map((flag, index) => (
              <li key={`${flag}-${index}`} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-rose-500" />
                <span>{flag}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {findings.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-[#2a2118]">Findings</h3>
          {findings.map((finding, index) => (
            <div
              key={`${finding.title}-${index}`}
              className="rounded-xl border border-[#ece2d0] bg-white px-4 py-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#f1e8d8] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#7a6547]">
                  {finding.category || "finding"}
                </span>
                <span className="text-sm font-semibold text-[#2a2118]">
                  {finding.title}
                </span>
              </div>
              {finding.detail && (
                <p className="mt-1 text-sm text-[#5a4630]">{finding.detail}</p>
              )}
              {finding.significance && (
                <p className="mt-1 text-xs text-[#8a7960]">
                  {finding.significance}
                </p>
              )}
              {keywordsFor(finding).length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {keywordsFor(finding).map((keyword, keywordIndex) => (
                    <button
                      key={`${keyword}-${keywordIndex}`}
                      type="button"
                      onClick={() => onSearch(keyword)}
                      className="flex items-center gap-1 rounded-full bg-amber-100/70 py-1 pl-2.5 pr-1.5 text-[11px] text-[#5a4630] hover:bg-amber-200"
                      title={`Search "${keyword}"`}
                    >
                      {keyword}
                      <Search className="h-3 w-3 text-amber-700" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {findings.length === 0 && considerations.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">
            Considerations
          </h3>
          <ul className="flex flex-col gap-1">
            {considerations.map((item, index) => (
              <li
                key={`${item}-${index}`}
                className="flex items-start gap-2 text-sm text-[#5a4630]"
              >
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {possibleConditions.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3">
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">
            Possible conditions to discuss
          </h3>
          <p className="mb-2 text-[11px] text-[#8a7960]">
            Possibilities only — not a diagnosis. Confirm with a qualified
            clinician.
          </p>
          <ul className="flex flex-col gap-1">
            {possibleConditions.map((condition, index) => (
              <li
                key={`${condition}-${index}`}
                className="flex items-start gap-2 text-sm text-[#5a4630]"
              >
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
                <span>{condition}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {Array.isArray(output.questionsToAsk) && output.questionsToAsk.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">
            Questions to ask
          </h3>
          <ul className="flex flex-col gap-1">
            {output.questionsToAsk.map((question, index) => (
              <li
                key={`${question}-${index}`}
                className="flex flex-col gap-1 text-sm text-[#5a4630]"
              >
                <span className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-emerald-500" />
                  <span>{question}</span>
                </span>
                {onAskQuestion && (
                  <span className="pl-3.5">
                    <BTDoctorQuestionAnswerView
                      question={question}
                      onAsk={onAskQuestion}
                    />
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {output.specialistType && (
        <p className="rounded-xl border border-[#ece2d0] bg-[#fbf7ef] px-4 py-2 text-xs text-[#5a4630]">
          <span className="font-semibold">Suggested clinician:</span>{" "}
          {output.specialistType}
        </p>
      )}

      {searchTerms.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">
            Search keywords
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {searchTerms.map((term, index) => (
              <button
                key={`${term}-${index}`}
                type="button"
                onClick={() => onSearch(term)}
                className="flex items-center gap-1 rounded-full bg-emerald-50 py-1 pl-2.5 pr-1.5 text-[11px] text-emerald-800 hover:bg-emerald-100"
                title={`Search "${term}"`}
              >
                {term}
                <Search className="h-3 w-3" />
              </button>
            ))}
          </div>
        </section>
      )}

      <p className="rounded-lg bg-[#fbf7ef] px-3 py-2 text-[11px] text-[#8a7960]">
        {output.disclaimer}
      </p>
    </div>
  );
}

export default BTDoctorOutputView;
