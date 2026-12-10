"use server";

// BTJobPosting.Server.ts — structured job posting extraction.

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_JOB_POSTING_SYSTEM,
  BT_JOB_POSTING_TEMPLATE,
  btJobPostingSections,
  type BTJobPostingAnalysis,
  type BTJobPostingInput,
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
