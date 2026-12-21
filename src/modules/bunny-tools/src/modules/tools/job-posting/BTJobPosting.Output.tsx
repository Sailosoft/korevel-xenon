"use client";

// BTJobPosting.Output.tsx — renders the normalized sections layer plus any
// generated interview questions. The full typed analysis is saved/exported via
// the generic path.

import { useState } from "react";
import { ExternalLink, FileText, Lightbulb, Loader2, Search, Sparkles } from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { btGoogleSearchUrl } from "../../../btFunctions";
import { BTSectionList } from "../../shared/BTStructuredView";
import { BTReadAloudButton } from "../../voice/BTVoice.Controls";
import type { BTOutputSection } from "../../../types/BTTypes";
import {
  BT_ARTICLE_READMODE_STORAGE_KEY,
  type BTArticleReadModePayload,
} from "../article/BTArticle.Prompt";
import {
  BT_JOB_POSTING_DIFFICULTIES,
  btNormalizeInterviewQuestions,
  type BTJobPostingDifficulty,
  type BTJobPostingInterviewQuestion,
  type BTJobPostingOutput,
} from "./BTJobPosting.Prompt";

const ARTICLE_TOOL_ROUTE = btGetTool("article")?.route ?? "/modules/bunny-tools/article";

function InterviewQuestionItem({
  item,
  index,
}: {
  item: BTJobPostingInterviewQuestion;
  index: number;
}) {
  const [showTip, setShowTip] = useState(false);
  return (
    <li className="rounded-xl border border-[#ece2d0] bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-[#2a2118]">
          <span className="mr-1.5 font-semibold text-amber-700">{index + 1}.</span>
          {item.question}
        </p>
        <div className="flex flex-shrink-0 items-center gap-1">
          <BTReadAloudButton
            text={item.question}
            label="Read question aloud"
            compact
          />
          {item.tip && (
            <button
              type="button"
              onClick={() => setShowTip((value) => !value)}
              className="flex flex-shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800 hover:bg-amber-100"
              aria-expanded={showTip}
            >
              <Lightbulb className="h-3 w-3" />
              {showTip ? "Hide tip" : "Show tip"}
            </button>
          )}
        </div>
      </div>
      {showTip && item.tip && (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-[#5a4630]">
          <span className="font-semibold text-amber-800">How to answer: </span>
          {item.tip}
        </p>
      )}
    </li>
  );
}

function openSearch(item: string) {
  window.open(btGoogleSearchUrl(item), "_blank", "noopener,noreferrer");
}

function openArticle(payload: BTArticleReadModePayload): boolean {
  try {
    window.localStorage.setItem(
      BT_ARTICLE_READMODE_STORAGE_KEY,
      JSON.stringify(payload),
    );
  } catch {
    return false;
  }
  window.open(
    `${ARTICLE_TOOL_ROUTE}?readmode=true`,
    "_blank",
    "noopener,noreferrer",
  );
  return true;
}

export interface BTJobPostingOutputViewProps {
  output: BTJobPostingOutput;
  sourceUrl?: string;
  onGenerateQuestions?: (difficulty: BTJobPostingDifficulty) => void;
  generatingDifficulty?: BTJobPostingDifficulty | null;
  questionsError?: string | null;
}

function btSafeHttpUrl(raw?: string): string | null {
  if (!raw?.trim()) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
  } catch {
    return null;
  }
  return null;
}

export function BTJobPostingOutputView({
  output,
  sourceUrl,
  onGenerateQuestions,
  generatingDifficulty = null,
  questionsError,
}: BTJobPostingOutputViewProps) {
  const [actionError, setActionError] = useState<string | null>(null);
  const [activeDifficulty, setActiveDifficulty] =
    useState<BTJobPostingDifficulty>(() => {
      const initial = btNormalizeInterviewQuestions(output.interviewQuestions);
      const first = BT_JOB_POSTING_DIFFICULTIES.find(
        (option) => (initial[option.value]?.length ?? 0) > 0,
      );
      return first?.value ?? "intermediate";
    });

  const questionsByDifficulty = btNormalizeInterviewQuestions(
    output.interviewQuestions,
  );
  const activeQuestions = questionsByDifficulty[activeDifficulty] ?? [];
  const activeTab = BT_JOB_POSTING_DIFFICULTIES.find(
    (option) => option.value === activeDifficulty,
  );
  const activeGenerating = generatingDifficulty === activeDifficulty;
  const hasAnyQuestions = Object.values(questionsByDifficulty).some(
    (questions) => (questions?.length ?? 0) > 0,
  );
  const showQuestionsSection = Boolean(onGenerateQuestions) || hasAnyQuestions;
  const proposedTitle = output.proposedTitle?.trim();
  const safeSourceUrl = btSafeHttpUrl(sourceUrl);

  const renderBubbleActions = (section: BTOutputSection, item: string) => {
    if (section.title !== "Topics to review" && section.title !== "Must-haves") {
      return null;
    }
    const isMustHave = section.title === "Must-haves";
    const articlePayload: BTArticleReadModePayload = isMustHave
      ? {
          topic: `How to and Steps: ${item}`,
          angle: `How to and Steps: explain how to ${item} with clear, sequential steps.`,
        }
      : { topic: item };

    return (
      <>
        <button
          type="button"
          onClick={() => openSearch(item)}
          className="rounded-full p-1 text-amber-700 hover:bg-amber-200"
          title={`Search "${item}" on Google`}
          aria-label={`Search "${item}" on Google`}
        >
          <Search className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => {
            setActionError(null);
            if (!openArticle(articlePayload)) {
              setActionError("Could not prepare the article request.");
            }
          }}
          className="rounded-full p-1 text-amber-700 hover:bg-amber-200"
          title={`Generate article for "${item}"`}
          aria-label={`Generate article for "${item}"`}
        >
          <FileText className="h-3 w-3" />
        </button>
      </>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {(proposedTitle || safeSourceUrl) && (
        <header className="flex flex-wrap items-start justify-between gap-2 border-b border-[#ece2d0] pb-3">
          <div className="min-w-0">
            {proposedTitle && (
              <h2 className="text-base font-bold text-[#2a2118]">{proposedTitle}</h2>
            )}
            {safeSourceUrl && (
              <p className="mt-0.5 truncate text-[11px] text-[#8a7960]">
                {safeSourceUrl}
              </p>
            )}
          </div>
          {safeSourceUrl && (
            <a
              href={safeSourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-shrink-0 items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#5a4630] hover:bg-amber-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open original posting
            </a>
          )}
        </header>
      )}
      <BTSectionList
        sections={output.sections}
        renderBubbleActions={renderBubbleActions}
      />

      {actionError && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs text-rose-700">
          {actionError}
        </p>
      )}

      {showQuestionsSection && (
        <section className="border-t border-[#ece2d0] pt-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#2a2118]">
              Interview questions
            </h3>
            <div
              role="tablist"
              aria-label="Question difficulty"
              className="flex items-center gap-1 rounded-lg border border-[#ece2d0] bg-[#fbf7ef] p-0.5"
            >
              {BT_JOB_POSTING_DIFFICULTIES.map((option) => {
                const active = option.value === activeDifficulty;
                const count = questionsByDifficulty[option.value]?.length ?? 0;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveDifficulty(option.value)}
                    className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? "bg-amber-100 text-[#2a2118]"
                        : "text-[#7a6547] hover:bg-amber-50"
                    }`}
                  >
                    {option.label}
                    {count > 0 && (
                      <span className="rounded-full bg-white/80 px-1.5 text-[10px] font-semibold text-amber-800">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div role="tabpanel">
            {activeQuestions.length > 0 ? (
              <div className="flex flex-col gap-2">
                {onGenerateQuestions && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onGenerateQuestions(activeDifficulty)}
                      disabled={activeGenerating}
                      className="flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#5a4630] hover:bg-amber-50 disabled:opacity-50"
                    >
                      {activeGenerating ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      {activeGenerating
                        ? "Generating…"
                        : `Regenerate ${activeTab?.label ?? ""} questions`}
                    </button>
                  </div>
                )}
                <ol className="flex flex-col gap-2">
                  {activeQuestions.map((item, index) => (
                    <InterviewQuestionItem
                      key={`${item.question}-${index}`}
                      item={item}
                      index={index}
                    />
                  ))}
                </ol>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#ece2d0] bg-[#fbf7ef] px-3 py-3">
                <p className="text-xs text-[#7a6547]">
                  No {activeTab?.label.toLowerCase() ?? ""} questions yet.
                </p>
                {onGenerateQuestions && (
                  <button
                    type="button"
                    onClick={() => onGenerateQuestions(activeDifficulty)}
                    disabled={activeGenerating}
                    className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-[#2a2118] hover:bg-amber-400 disabled:opacity-50"
                  >
                    {activeGenerating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {activeGenerating
                      ? "Generating…"
                      : `Generate ${activeTab?.label ?? ""} questions`}
                  </button>
                )}
              </div>
            )}
          </div>

          {questionsError && (
            <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs text-rose-700">
              {questionsError}
            </p>
          )}
        </section>
      )}
    </div>
  );
}

export default BTJobPostingOutputView;
