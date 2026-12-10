"use server";

// BTMentalModel.Server.ts — decision stress-test.

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_MENTAL_MODEL_SYSTEM,
  BT_MENTAL_MODEL_TEMPLATE,
  type BTMentalModelInput,
  type BTMentalModelOutput,
} from "./BTMentalModel.Prompt";

const stringArray = (description: string) => ({
  type: "array" as const,
  description,
  items: { type: "string" as const, description: "A single item." },
});

const MENTAL_MODEL_SCHEMA: HelixAISchemaOptions = {
  name: "bt_mental_model",
  description: "A decision analysis with assumptions, biases, options, and recommendation.",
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
    secondOrderConsequences: stringArray("Second-order consequences."),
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
      description: "Options with pros, cons, and a rough score.",
      items: {
        type: "object",
        description: "An option.",
        properties: {
          option: { type: "string", description: "The option." },
          pros: stringArray("Pros of the option."),
          cons: stringArray("Cons of the option."),
          score: { type: "string", description: "Rough score or rating." },
        },
      },
    },
    recommendation: {
      type: "string",
      description: "Recommendation with conditions and what would change it.",
    },
    journalPrompts: stringArray("Prompts for further reflection."),
  },
};

function toArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export async function btRunMentalModel(
  input: BTMentalModelInput,
  context?: BTRunContext,
): Promise<BTMentalModelOutput> {
  if (!input.decision.trim()) throw new Error("Describe the decision first.");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_MENTAL_MODEL_SYSTEM,
      template: BT_MENTAL_MODEL_TEMPLATE,
      input: input as unknown as Record<string, unknown>,
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: MENTAL_MODEL_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 6000,
    });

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
      secondOrderConsequences: toArray(result.secondOrderConsequences),
      biases: Array.isArray(result.biases)
        ? (result.biases as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              bias: typeof item.bias === "string" ? item.bias : "",
              mitigation:
                typeof item.mitigation === "string" ? item.mitigation : "",
            }))
        : [],
      options: Array.isArray(result.options)
        ? (result.options as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              option: typeof item.option === "string" ? item.option : "",
              pros: toArray(item.pros),
              cons: toArray(item.cons),
              score: typeof item.score === "string" ? item.score : "",
            }))
        : [],
      recommendation:
        typeof result.recommendation === "string" ? result.recommendation : "",
      journalPrompts: toArray(result.journalPrompts),
    };
  } catch (error) {
    throw btNormalizeToolError("mental-model", error);
  }
}
