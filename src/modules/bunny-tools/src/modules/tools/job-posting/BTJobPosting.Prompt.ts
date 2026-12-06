// BTJobPosting.Prompt.ts — types + prompt for Job Posting Review.

export interface BTJobPostingInput {
  posting: string;
  background: string;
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
