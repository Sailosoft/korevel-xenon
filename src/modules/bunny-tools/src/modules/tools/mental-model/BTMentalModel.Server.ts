"use server";

// BTMentalModel.Server.ts — decision stress-test + weighted matrix analysis.

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import { BT_LIMITS } from "../../../btFunctions";
import {
  BT_MENTAL_MODEL_SYSTEM,
  BT_MENTAL_MODEL_TEMPLATE,
  btDefaultDecisionCriteria,
  type BTDecisionCriterion,
  type BTMentalModelBaseRate,
  type BTMentalModelCriterionScore,
  type BTMentalModelInput,
  type BTMentalModelOption,
  type BTMentalModelOutput,
} from "./BTMentalModel.Prompt";

const stringArray = (description: string) => ({
  type: "array" as const,
  description,
  items: { type: "string" as const, description: "A single item." },
});

const MENTAL_MODEL_SCHEMA: HelixAISchemaOptions = {
  name: "bt_mental_model",
  description:
    "A decision analysis with a weighted option matrix, base rates, pre-mortem, biases, and a recommendation.",
  properties: {
    firstPrinciples: stringArray("First-principles breakdown."),
    assumptions: {
      type: "array",
      description: "Hidden assumptions and how to test them.",
      items: {
        type: "object",
        description: "An assumption.",
        properties: {
          assumption: { type: "string", description: "The assumption." },
          test: { type: "string", description: "Cheap way to test it." },
        },
      },
    },
    baseRates: {
      type: "array",
      description: "Outside-view reference classes and their base rates.",
      items: {
        type: "object",
        description: "A base rate.",
        properties: {
          referenceClass: {
            type: "string",
            description: "The reference class.",
          },
          baseRate: {
            type: "string",
            description: "A realistic base rate or outcome frequency.",
          },
          implication: {
            type: "string",
            description: "What this implies for the decision.",
          },
        },
      },
    },
    secondOrderConsequences: stringArray("Second-order consequences."),
    preMortem: stringArray(
      "Pre-mortem: assume the decision failed and explain why.",
    ),
    inversion: stringArray("Inversion: what would guarantee failure."),
    biases: {
      type: "array",
      description: "Likely biases and mitigations.",
      items: {
        type: "object",
        description: "A bias.",
        properties: {
          bias: { type: "string", description: "The bias." },
          mitigation: { type: "string", description: "How to counter it." },
        },
      },
    },
    options: {
      type: "array",
      description:
        "Options scored 0-10 against every criterion, with pros and cons.",
      items: {
        type: "object",
        description: "An option.",
        properties: {
          option: { type: "string", description: "The option." },
          description: {
            type: "string",
            description: "One-line description of the option.",
          },
          criterionScores: {
            type: "array",
            description: "One 0-10 score per criterion.",
            items: {
              type: "object",
              description: "A criterion score.",
              properties: {
                criterion: {
                  type: "string",
                  description: "The criterion label, copied exactly.",
                },
                score: {
                  type: "number",
                  description: "Score from 0 to 10.",
                },
                rationale: {
                  type: "string",
                  description: "One-line justification for the score.",
                },
              },
            },
          },
          pros: stringArray("Pros of the option."),
          cons: stringArray("Cons of the option."),
        },
      },
    },
    recommendation: {
      type: "string",
      description:
        "Recommendation narrative with conditions and what would change it.",
    },
    recommendedOption: {
      type: "string",
      description: "The name of the recommended option.",
    },
    conditions: stringArray("Conditions under which the recommendation holds."),
    whatWouldChangeIt: stringArray(
      "Evidence or events that would change the recommendation.",
    ),
    killCriteria: stringArray(
      "Falsifiable criteria that should trigger a reversal or stop.",
    ),
    confidence: {
      type: "number",
      description: "Confidence in the recommendation, 0-100.",
    },
    suggestedReviewDate: {
      type: "string",
      description: "A suggested review date or interval (e.g. 2026-03-01).",
    },
    journalPrompts: stringArray("Prompts for further reflection."),
  },
};

function toArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function clampScore(value: unknown): number {
  const numeric = toNumber(value);
  if (numeric === null) return 0;
  return Math.min(10, Math.max(0, numeric));
}

function normalizeCriterionScores(
  value: unknown,
): BTMentalModelCriterionScore[] {
  return Array.isArray(value)
    ? (value as Array<Record<string, unknown>>)
        .filter((item) => item && typeof item === "object")
        .map((item) => ({
          criterion: typeof item.criterion === "string" ? item.criterion : "",
          score: clampScore(item.score),
          rationale:
            typeof item.rationale === "string" ? item.rationale : undefined,
        }))
        .filter((item) => item.criterion.trim().length > 0)
    : [];
}

function normalizeOptions(value: unknown): BTMentalModelOption[] {
  return Array.isArray(value)
    ? (value as Array<Record<string, unknown>>)
        .filter((item) => item && typeof item === "object")
        .slice(0, BT_LIMITS.decisionOptions)
        .map((item) => ({
          option: typeof item.option === "string" ? item.option : "",
          description:
            typeof item.description === "string" ? item.description : undefined,
          criterionScores: normalizeCriterionScores(item.criterionScores),
          pros: toArray(item.pros),
          cons: toArray(item.cons),
          score: typeof item.score === "string" ? item.score : undefined,
        }))
        .filter((item) => item.option.trim().length > 0)
    : [];
}

function normalizeBaseRates(value: unknown): BTMentalModelBaseRate[] {
  return Array.isArray(value)
    ? (value as Array<Record<string, unknown>>)
        .filter((item) => item && typeof item === "object")
        .map((item) => ({
          referenceClass:
            typeof item.referenceClass === "string" ? item.referenceClass : "",
          baseRate: typeof item.baseRate === "string" ? item.baseRate : "",
          implication:
            typeof item.implication === "string" ? item.implication : "",
        }))
        .filter((item) => item.referenceClass.trim().length > 0)
    : [];
}

function resolveCriteria(input: BTMentalModelInput): BTDecisionCriterion[] {
  const supplied = (input.criteria ?? [])
    .map((criterion, index) => ({
      id: criterion.id?.trim() || `criterion-${index}`,
      label: criterion.label?.trim() ?? "",
      weight: Number.isFinite(criterion.weight)
        ? Math.min(5, Math.max(1, criterion.weight))
        : 3,
    }))
    .filter((criterion) => criterion.label.length > 0)
    .slice(0, BT_LIMITS.decisionCriteria);

  return supplied.length > 0 ? supplied : btDefaultDecisionCriteria();
}

function buildDecisionFrame(input: BTMentalModelInput): string {
  const frame: string[] = [];

  if (input.decisionType) {
    frame.push(
      `- Decision type: ${
        input.decisionType === "one-way"
          ? "one-way door (hard to reverse)"
          : "two-way door (reversible)"
      }`,
    );
  }
  if (input.stakes) frame.push(`- Stakes: ${input.stakes}`);
  if (input.reversibility) {
    frame.push(`- Reversibility: ${input.reversibility}`);
  }
  if (input.timeHorizon?.trim()) {
    frame.push(`- Time horizon: ${input.timeHorizon.trim()}`);
  }
  if (input.decisionBy?.trim()) {
    frame.push(`- Decide by: ${input.decisionBy.trim()}`);
  }
  if (Number.isFinite(input.confidence) && input.confidence > 0) {
    frame.push(`- Stated confidence: ${Math.round(input.confidence)}%`);
  }

  return frame.length > 0 ? `## Decision Frame\n\n${frame.join("\n")}` : "";
}

export async function btRunMentalModel(
  input: BTMentalModelInput,
  context?: BTRunContext,
): Promise<BTMentalModelOutput> {
  if (!input.decision.trim()) throw new Error("Describe the decision first.");

  const criteria = resolveCriteria(input);

  const criteriaBlock = [
    "## Criteria and weights",
    "",
    ...criteria.map(
      (criterion) => `- ${criterion.label} — weight ${criterion.weight}/5`,
    ),
    "",
    "Return one criterionScores entry per option for every criterion above. Copy each criterion label exactly. Use a 0-10 score.",
  ].join("\n");

  const optionsBlock = input.options.trim()
    ? `## Options considered\n\n${input.options.trim()}`
    : "## Options considered\n\n(derive the plausible options from the decision)";

  const valuesBlock = input.values.trim()
    ? `## Values / goals\n\n${input.values.trim()}`
    : "";

  const stakeholdersBlock = input.stakeholders.trim()
    ? `## Stakeholders\n\n${input.stakeholders.trim()}`
    : "";

  const killBlock = input.killCriteria.trim()
    ? `## User kill criteria (what would change their mind)\n\n${input.killCriteria.trim()}`
    : "";

  const extraBlock = [
    buildDecisionFrame(input),
    valuesBlock,
    stakeholdersBlock,
    criteriaBlock,
    optionsBlock,
    killBlock,
  ]
    .filter((block) => block.trim().length > 0)
    .join("\n\n");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_MENTAL_MODEL_SYSTEM,
      template: BT_MENTAL_MODEL_TEMPLATE,
      input: {
        decision: input.decision,
        context: input.context,
        constraints: input.constraints,
      },
      context,
      extraBlock,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: MENTAL_MODEL_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 8000,
    });

    const confidence = toNumber(result.confidence);

    return {
      firstPrinciples: toArray(result.firstPrinciples),
      assumptions: Array.isArray(result.assumptions)
        ? (result.assumptions as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              assumption:
                typeof item.assumption === "string" ? item.assumption : "",
              test: typeof item.test === "string" ? item.test : "",
            }))
        : [],
      baseRates: normalizeBaseRates(result.baseRates),
      secondOrderConsequences: toArray(result.secondOrderConsequences),
      preMortem: toArray(result.preMortem),
      inversion: toArray(result.inversion),
      biases: Array.isArray(result.biases)
        ? (result.biases as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              bias: typeof item.bias === "string" ? item.bias : "",
              mitigation:
                typeof item.mitigation === "string" ? item.mitigation : "",
            }))
        : [],
      options: normalizeOptions(result.options),
      recommendation:
        typeof result.recommendation === "string" ? result.recommendation : "",
      recommendedOption:
        typeof result.recommendedOption === "string"
          ? result.recommendedOption
          : undefined,
      conditions: toArray(result.conditions),
      whatWouldChangeIt: toArray(result.whatWouldChangeIt),
      killCriteria: toArray(result.killCriteria),
      confidence:
        confidence === null
          ? Number.isFinite(input.confidence)
            ? input.confidence
            : undefined
          : Math.min(100, Math.max(0, confidence)),
      suggestedReviewDate:
        typeof result.suggestedReviewDate === "string"
          ? result.suggestedReviewDate
          : undefined,
      journalPrompts: toArray(result.journalPrompts),
    };
  } catch (error) {
    throw btNormalizeToolError("mental-model", error);
  }
}
