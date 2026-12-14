"use server";

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_REGEX_SYSTEM,
  BT_REGEX_TEMPLATE,
  type BTRegexGeneratorInput,
  type BTRegexGeneratorOutput,
} from "./BTRegexGenerator.Prompt";

const stringArray = (description: string) => ({
  type: "array" as const,
  description,
  items: { type: "string" as const, description: "A single item." },
});

const REGEX_SCHEMA: HelixAISchemaOptions = {
  name: "bt_regex_generator",
  description: "A regex pattern with explanation, examples, rules, and safety notes.",
  properties: {
    pattern: { type: "string", description: "The main regular expression pattern." },
    flags: { type: "string", description: "Regex flags such as g, i, m." },
    flavor: { type: "string", description: "Target regex flavor." },
    explanation: {
      type: "array",
      description: "Token/part explanations.",
      items: {
        type: "object",
        description: "One token explanation.",
        properties: {
          part: { type: "string", description: "Pattern token/part." },
          meaning: { type: "string", description: "What it matches/does." },
        },
      },
    },
    examples: {
      type: "array",
      description: "Examples and their matches.",
      items: {
        type: "object",
        description: "One example with matches.",
        properties: {
          input: { type: "string", description: "Example input text." },
          matches: stringArray("Matches found."),
          groups: stringArray("Captured group values."),
        },
      },
    },
    captureGroups: {
      type: "array",
      description: "Named capture groups.",
      items: {
        type: "object",
        description: "One named capture group.",
        properties: {
          name: { type: "string", description: "Group name." },
          description: { type: "string", description: "What the group captures." },
        },
      },
    },
    extractionRules: {
      type: "array",
      description: "Field extraction rules.",
      items: {
        type: "object",
        description: "One field extraction rule.",
        properties: {
          field: { type: "string", description: "Output field name." },
          pattern: { type: "string", description: "Pattern for this field." },
          description: { type: "string", description: "How it works." },
        },
      },
    },
    edgeCases: stringArray("Edge cases to test or watch."),
    warnings: stringArray("Warnings such as ReDoS risk or flavor limits."),
  },
};

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
    : [];
}

export async function btRunRegexGenerator(
  input: BTRegexGeneratorInput,
  context?: BTRunContext,
): Promise<BTRegexGeneratorOutput> {
  if (!input.description.trim()) throw new Error("Describe what the regex should match.");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_REGEX_SYSTEM,
      template: BT_REGEX_TEMPLATE,
      input: {
        description: input.description,
        flavor: input.flavor,
        mode: input.mode,
        flags: input.flags,
        sampleText: input.sampleText,
      },
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: REGEX_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 4500,
    });

    return {
      pattern: toText(result.pattern),
      flags: toText(result.flags) || input.flags,
      flavor: toText(result.flavor) || input.flavor,
      explanation: Array.isArray(result.explanation)
        ? (result.explanation as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              part: toText(item.part),
              meaning: toText(item.meaning),
            }))
            .filter((item) => item.part.length > 0)
        : [],
      examples: Array.isArray(result.examples)
        ? (result.examples as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              input: toText(item.input),
              matches: toArray(item.matches),
              groups: toArray(item.groups),
            }))
        : [],
      captureGroups: Array.isArray(result.captureGroups)
        ? (result.captureGroups as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              name: toText(item.name),
              description: toText(item.description),
            }))
            .filter((item) => item.name.length > 0)
        : [],
      extractionRules: Array.isArray(result.extractionRules)
        ? (result.extractionRules as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              field: toText(item.field),
              pattern: toText(item.pattern),
              description: toText(item.description),
            }))
            .filter((item) => item.field.length > 0 || item.pattern.length > 0)
        : [],
      edgeCases: toArray(result.edgeCases).slice(0, 20),
      warnings: toArray(result.warnings).slice(0, 20),
    };
  } catch (error) {
    throw btNormalizeToolError("regex-generator", error);
  }
}
