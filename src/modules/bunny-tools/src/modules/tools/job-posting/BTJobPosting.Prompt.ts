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

export interface BTJobPostingOutput {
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
1. The true core mission of the role in one paragraph.
2. Requirements with an estimated frequency and weight.
3. Pain points the hire is expected to solve.
4. Transferable skills from the candidate background.
5. Ghost-job and red flags.
6. Keyword coverage against the posting with concrete suggestions.
7. A counter-resume description tailored to the posting.
8. Topics to review before applying or interviewing.
9. Non-negotiable must-haves.
10. Nice-to-have / wish-list items.`;
