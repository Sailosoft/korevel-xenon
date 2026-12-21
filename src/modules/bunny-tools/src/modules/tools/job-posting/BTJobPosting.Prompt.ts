// BTJobPosting.Prompt.ts — types + prompt for Job Posting Review.

import type { BTOutputSection } from "../../../types/BTTypes";

export interface BTJobPostingInput {
  posting: string;
  background: string;
  sourceMode?: "content" | "url";
  url?: string;
}

export interface BTJobPostingRequirement {
  requirement: string;
  frequency: string;
  weight: string;
  notes?: string;
}

export interface BTJobPostingKeyword {
  keyword: string;
  covered: string;
  suggestion: string;
}

export type BTJobPostingDifficulty = "easy" | "intermediate" | "hard";

export interface BTJobPostingInterviewQuestion {
  question: string;
  tip: string;
}

export interface BTJobPostingInterviewQuestionSet {
  difficulty: BTJobPostingDifficulty;
  questions: BTJobPostingInterviewQuestion[];
}

export type BTJobPostingInterviewQuestionsByDifficulty = Partial<
  Record<BTJobPostingDifficulty, BTJobPostingInterviewQuestion[]>
>;

/** Accept the current per-difficulty map and the legacy single-set shape. */
export function btNormalizeInterviewQuestions(
  value: unknown,
): BTJobPostingInterviewQuestionsByDifficulty {
  if (!value || typeof value !== "object") return {};
  const record = value as Record<string, unknown>;

  const normalizeList = (raw: unknown): BTJobPostingInterviewQuestion[] =>
    Array.isArray(raw)
      ? raw
          .filter(
            (item): item is Record<string, unknown> =>
              Boolean(item) && typeof item === "object",
          )
          .map((item) => ({
            question:
              typeof item.question === "string" ? item.question.trim() : "",
            tip: typeof item.tip === "string" ? item.tip.trim() : "",
          }))
          .filter((item) => item.question.length > 0)
      : [];

  if (Array.isArray(record.questions)) {
    const difficulty = record.difficulty;
    if (
      difficulty === "easy" ||
      difficulty === "intermediate" ||
      difficulty === "hard"
    ) {
      const questions = normalizeList(record.questions);
      return questions.length > 0 ? { [difficulty]: questions } : {};
    }
    return {};
  }

  const result: BTJobPostingInterviewQuestionsByDifficulty = {};
  for (const difficulty of BT_JOB_POSTING_DIFFICULTIES) {
    const questions = normalizeList(record[difficulty.value]);
    if (questions.length > 0) result[difficulty.value] = questions;
  }
  return result;
}

export const BT_JOB_POSTING_DIFFICULTIES: Array<{
  value: BTJobPostingDifficulty;
  label: string;
  hint: string;
  instruction: string;
}> = [
  {
    value: "easy",
    label: "Easy",
    hint: "Core screening and fundamentals.",
    instruction:
      "Easy: focus on core screening questions and fundamentals a candidate should answer confidently.",
  },
  {
    value: "intermediate",
    label: "Intermediate",
    hint: "Applied, role-specific problem solving.",
    instruction:
      "Intermediate: focus on applied, role-specific scenarios, problem solving, and practical examples.",
  },
  {
    value: "hard",
    label: "Hard",
    hint: "Deep systems, trade-offs, and edge cases.",
    instruction:
      "Hard: focus on deep systems thinking, trade-offs, edge cases, and high-bar problem solving.",
  },
];

export interface BTJobPostingOutput {
  proposedTitle: string;
  coreMission: string;
  frequencyAndWeighting: BTJobPostingRequirement[];
  painPoints: string[];
  transferableSkills: string[];
  redFlags: string[];
  keywordCoverage: BTJobPostingKeyword[];
  counterResumeDescription: string;
  topicsToReview: string[];
  mustHaves: string[];
  niceToHaves: string[];
  /** Normalized presentation layer for the custom UI. */
  sections: BTOutputSection[];
  /** Generated interview questions per difficulty (legacy runs may store a single set). */
  interviewQuestions?: BTJobPostingInterviewQuestionsByDifficulty;
}

/** The typed analysis without the derived `sections` layer. */
export type BTJobPostingAnalysis = Omit<BTJobPostingOutput, "sections">;

/**
 * Build the `BTOutputSection[]` presentation layer from the typed analysis.
 * `bubble`/`list` content is newline-separated; markdown fields stay markdown.
 */
export function btJobPostingSections(
  output: BTJobPostingAnalysis,
): BTOutputSection[] {
  const sections: BTOutputSection[] = [];

  if (output.coreMission.trim()) {
    sections.push({
      title: "Core mission",
      content: output.coreMission,
      contentType: "markdown",
    });
  }

  if (output.frequencyAndWeighting.length > 0) {
    sections.push({
      title: "Requirements & weighting",
      content: output.frequencyAndWeighting
        .map((item) => {
          const meta = [item.frequency, item.weight]
            .filter((value) => value.trim().length > 0)
            .join(" / ");
          const line = [item.requirement, meta].filter(Boolean).join(" — ");
          return item.notes ? `${line} (${item.notes})` : line;
        })
        .join("\n"),
      contentType: "list",
    });
  }

  const bubbles: Array<[string, string[]]> = [
    ["Pain points", output.painPoints],
    ["Transferable skills", output.transferableSkills],
    ["Red flags", output.redFlags],
    ["Topics to review", output.topicsToReview],
    ["Must-haves", output.mustHaves],
    ["Nice-to-haves", output.niceToHaves],
  ];
  for (const [title, items] of bubbles) {
    if (items.length === 0) continue;
    sections.push({
      title,
      content: items.join("\n"),
      contentType: "bubble",
    });
  }

  if (output.keywordCoverage.length > 0) {
    sections.push({
      title: "Keyword coverage",
      content: output.keywordCoverage
        .map((item) =>
          [item.keyword, item.covered, item.suggestion]
            .filter((value) => value.trim().length > 0)
            .join(" — "),
        )
        .join("\n"),
      contentType: "list",
    });
  }

  if (output.counterResumeDescription.trim()) {
    sections.push({
      title: "Counter-resume description",
      content: output.counterResumeDescription,
      contentType: "markdown",
    });
  }

  return sections;
}

export const BT_JOB_POSTING_SYSTEM = `You are a skeptical hiring analyst. Deconstruct a job posting so a candidate can understand what the employer truly wants. Do not flatter the posting. Distinguish genuine must-haves from wish-list items, identify ghost-job and red flags, and give concrete interview preparation topics. Never fabricate details that are not supported by the posting or background.`;

export const BT_JOB_POSTING_TEMPLATE = `Analyze the job posting and optional candidate background provided below.

Return:
1. A concise proposed title for this job posting review, including the role title plus company or location when the posting provides them.
2. The true core mission of the role in one paragraph.
3. Requirements with an estimated frequency and weight.
4. Pain points the hire is expected to solve.
5. Transferable skills from the candidate background.
6. Ghost-job and red flags.
7. Keyword coverage against the posting with concrete suggestions.
8. A counter-resume description tailored to the posting.
9. Topics to review before applying or interviewing.
10. Non-negotiable must-haves.
11. Nice-to-have / wish-list items.`;

export const BT_JOB_POSTING_INTERVIEW_SYSTEM = `You are a senior interviewer and interview coach. Generate realistic interview questions the candidate may be asked for this specific role, grounded in the job posting, the review analysis, and the candidate's background when provided. Make questions concrete and role-specific rather than generic trivia. For each question, include a short practical tip explaining how to answer it: what structure to use (for example STAR), which evidence or experience from the background to emphasize, and pitfalls to avoid. Never fabricate candidate experience; when the background is thin or missing, make the tip about how to answer honestly and what to prepare.`;

export const BT_JOB_POSTING_INTERVIEW_TEMPLATE = `Generate interview questions for the candidate for the role described below.

Difficulty: {{difficulty}}

Use the job posting, candidate background, and current review analysis provided. Return 8–10 questions tailored to this role and candidate, each with a concise answer tip.`;
