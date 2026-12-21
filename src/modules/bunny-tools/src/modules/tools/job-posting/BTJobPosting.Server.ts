"use server";

// BTJobPosting.Server.ts — structured job posting extraction.

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import { btStructuredToMarkdown } from "../../../btFunctions.export";
import {
  BT_JOB_POSTING_DIFFICULTIES,
  BT_JOB_POSTING_INTERVIEW_SYSTEM,
  BT_JOB_POSTING_INTERVIEW_TEMPLATE,
  BT_JOB_POSTING_SYSTEM,
  BT_JOB_POSTING_TEMPLATE,
  btJobPostingSections,
  type BTJobPostingAnalysis,
  type BTJobPostingDifficulty,
  type BTJobPostingInput,
  type BTJobPostingInterviewQuestionSet,
  type BTJobPostingOutput,
} from "./BTJobPosting.Prompt";

const stringArray = (description: string) => ({
  type: "array" as const,
  description,
  items: { type: "string" as const, description: "A single item." },
});

const JOB_POSTING_SCHEMA: HelixAISchemaOptions = {
  name: "bt_job_posting_review",
  description: "A structured deconstruction of a job posting.",
  properties: {
    proposedTitle: {
      type: "string",
      description:
        "A concise proposed title for this job posting review, e.g. 'Senior Backend Engineer — Acme Corp'.",
    },
    coreMission: { type: "string", description: "The true core mission of the role." },
    frequencyAndWeighting: {
      type: "array",
      description: "Requirements with frequency and weighting.",
      items: {
        type: "object",
        description: "One requirement.",
        properties: {
          requirement: { type: "string", description: "The requirement." },
          frequency: {
            type: "string",
            description: "How often the work is likely performed, e.g. daily.",
          },
          weight: {
            type: "string",
            description: "Relative importance, e.g. high / medium / low.",
          },
          notes: { type: "string", description: "Optional nuance (empty when none)." },
        },
      },
    },
    painPoints: stringArray("Problems the hire is expected to solve."),
    transferableSkills: stringArray("Candidate skills that transfer to this role."),
    redFlags: stringArray("Ghost-job indicators and red flags."),
    keywordCoverage: {
      type: "array",
      description: "Keyword coverage against the posting.",
      items: {
        type: "object",
        description: "One keyword.",
        properties: {
          keyword: { type: "string", description: "The keyword or phrase." },
          covered: {
            type: "string",
            description: "Whether/where it is covered in the background.",
          },
          suggestion: { type: "string", description: "How to improve coverage." },
        },
      },
    },
    counterResumeDescription: {
      type: "string",
      description: "A tailored counter-resume summary for this posting.",
    },
    topicsToReview: stringArray("Topics to review before applying or interviewing."),
    mustHaves: stringArray("Non-negotiable must-haves."),
    niceToHaves: stringArray("Wish-list / nice-to-have items."),
  },
};

function toArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function normalize(result: Record<string, unknown>): BTJobPostingAnalysis {
  return {
    proposedTitle:
      typeof result.proposedTitle === "string" ? result.proposedTitle.trim() : "",
    coreMission: typeof result.coreMission === "string" ? result.coreMission : "",
    frequencyAndWeighting: Array.isArray(result.frequencyAndWeighting)
      ? (result.frequencyAndWeighting as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            requirement:
              typeof item.requirement === "string" ? item.requirement : "",
            frequency: typeof item.frequency === "string" ? item.frequency : "",
            weight: typeof item.weight === "string" ? item.weight : "",
            notes: typeof item.notes === "string" ? item.notes : undefined,
          }))
      : [],
    painPoints: toArray(result.painPoints),
    transferableSkills: toArray(result.transferableSkills),
    redFlags: toArray(result.redFlags),
    keywordCoverage: Array.isArray(result.keywordCoverage)
      ? (result.keywordCoverage as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            keyword: typeof item.keyword === "string" ? item.keyword : "",
            covered: typeof item.covered === "string" ? item.covered : "",
            suggestion: typeof item.suggestion === "string" ? item.suggestion : "",
          }))
      : [],
    counterResumeDescription:
      typeof result.counterResumeDescription === "string"
        ? result.counterResumeDescription
        : "",
    topicsToReview: toArray(result.topicsToReview),
    mustHaves: toArray(result.mustHaves),
    niceToHaves: toArray(result.niceToHaves),
  };
}

export async function btRunJobPosting(
  input: BTJobPostingInput,
  context?: BTRunContext,
): Promise<BTJobPostingOutput> {
  if (!input.posting.trim()) throw new Error("A job posting is required.");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_JOB_POSTING_SYSTEM,
      template: BT_JOB_POSTING_TEMPLATE,
      input: input as unknown as Record<string, unknown>,
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: JOB_POSTING_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 6000,
    });

    const analysis = normalize(result);
    const output: BTJobPostingOutput = {
      ...analysis,
      sections: btJobPostingSections(analysis),
    };
    return output;
  } catch (error) {
    throw btNormalizeToolError("job-posting", error);
  }
}

const INTERVIEW_QUESTIONS_SCHEMA: HelixAISchemaOptions = {
  name: "bt_job_posting_interview_questions",
  description:
    "Role-specific interview questions for the candidate with answer advice tips.",
  properties: {
    questions: {
      type: "array",
      description: "Interview questions tailored to the role and candidate.",
      items: {
        type: "object",
        description: "One interview question with an answer tip.",
        properties: {
          question: { type: "string", description: "The interview question." },
          tip: {
            type: "string",
            description:
              "Short practical advice on how the candidate should answer it.",
          },
        },
      },
    },
  },
};

export async function btGenerateInterviewQuestions(params: {
  input: BTJobPostingInput;
  analysis: BTJobPostingOutput;
  difficulty: BTJobPostingDifficulty;
  context?: BTRunContext;
}): Promise<BTJobPostingInterviewQuestionSet> {
  if (!params.input.posting.trim()) {
    throw new Error("A job posting is required.");
  }
  const difficultyConfig =
    BT_JOB_POSTING_DIFFICULTIES.find(
      (item) => item.value === params.difficulty,
    ) ?? BT_JOB_POSTING_DIFFICULTIES[1];
  const difficulty = difficultyConfig.value;

  try {
    const analysisRecord = {
      coreMission: params.analysis.coreMission,
      frequencyAndWeighting: params.analysis.frequencyAndWeighting,
      painPoints: params.analysis.painPoints,
      transferableSkills: params.analysis.transferableSkills,
      redFlags: params.analysis.redFlags,
      keywordCoverage: params.analysis.keywordCoverage,
      counterResumeDescription: params.analysis.counterResumeDescription,
      topicsToReview: params.analysis.topicsToReview,
      mustHaves: params.analysis.mustHaves,
      niceToHaves: params.analysis.niceToHaves,
    };

    const extraBlock = [
      `## Job Posting\n\n${params.input.posting}`,
      `## Candidate Background\n\n${params.input.background.trim() || "(not provided)"}`,
      `## Current Review Analysis\n\n${btStructuredToMarkdown(
        analysisRecord as unknown as Record<string, unknown>,
      )}`,
    ].join("\n\n");

    const { system, user } = btBuildPrompt({
      baseSystem: BT_JOB_POSTING_INTERVIEW_SYSTEM,
      template: BT_JOB_POSTING_INTERVIEW_TEMPLATE,
      input: { difficulty: difficultyConfig.instruction },
      context: params.context,
      extraBlock,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: INTERVIEW_QUESTIONS_SCHEMA,
      aiConfig: params.context?.aiConfig,
      temperature: params.context?.aiConfig?.temperature,
      maxToken: 4500,
    });

    const questions = Array.isArray(result.questions)
      ? (result.questions as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            question:
              typeof item.question === "string" ? item.question.trim() : "",
            tip: typeof item.tip === "string" ? item.tip.trim() : "",
          }))
          .filter((item) => item.question.length > 0)
          .slice(0, 12)
      : [];

    if (questions.length === 0) {
      throw new Error(
        "The model returned no interview questions. Try again or choose another difficulty.",
      );
    }

    return { difficulty, questions };
  } catch (error) {
    throw btNormalizeToolError("job-posting-interview", error);
  }
}
