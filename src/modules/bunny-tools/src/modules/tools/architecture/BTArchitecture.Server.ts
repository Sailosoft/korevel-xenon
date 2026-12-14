"use server";

// BTArchitecture.Server.ts — structured architecture generation + refinement.

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_ARCHITECTURE_REFINE_SYSTEM,
  BT_ARCHITECTURE_SYSTEM,
  BT_ARCHITECTURE_TEMPLATE,
  btLengthWordsLabel,
  type BTArchitectureInput,
  type BTArchitectureOutput,
} from "./BTArchitecture.Prompt";
import { BT_LIMITS } from "../../../btFunctions";
import { btStructuredToMarkdown } from "../../../btFunctions.export";

const stringArray = (description: string) => ({
  type: "array" as const,
  description,
  items: { type: "string" as const, description: "A single item." },
});

const ARCHITECTURE_PROPERTIES = {
  title: { type: "string" as const, description: "Architecture title." },
  sections: {
    type: "array" as const,
    description: "One section per supplied template field.",
    items: {
      type: "object" as const,
      description: "An architecture section.",
      properties: {
        title: { type: "string" as const, description: "Section title (mirrors the field)." },
        content: {
          type: "string" as const,
          description: "Markdown content for the section.",
        },
      },
    },
  },
  tradeoffs: {
    type: "array" as const,
    description: "Key trade-offs and recommendations.",
    items: {
      type: "object" as const,
      description: "A trade-off.",
      properties: {
        tradeoff: { type: "string" as const, description: "The trade-off." },
        recommendation: { type: "string" as const, description: "Recommended choice." },
      },
    },
  },
  risks: stringArray("Architecture risks."),
  nextSteps: stringArray("Concrete next steps."),
  openQuestions: stringArray("Open questions and assumptions to confirm."),
};

const ARCHITECTURE_SCHEMA: HelixAISchemaOptions = {
  name: "bt_architecture",
  description: "A structured system architecture with sections and trade-offs.",
  properties: ARCHITECTURE_PROPERTIES,
};

const ARCHITECTURE_REFINE_SCHEMA: HelixAISchemaOptions = {
  name: "bt_architecture_refine",
  description:
    "A refined system architecture plus a concise summary of applied changes.",
  properties: {
    ...ARCHITECTURE_PROPERTIES,
    changeSummary: stringArray("Concise bullet list of changes applied."),
  },
};

function toArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function normalize(result: Record<string, unknown>): BTArchitectureOutput {
  return {
    title: typeof result.title === "string" ? result.title : "Architecture",
    sections: Array.isArray(result.sections)
      ? (result.sections as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            title: typeof item.title === "string" ? item.title : "Section",
            content: typeof item.content === "string" ? item.content : "",
          }))
      : [],
    tradeoffs: Array.isArray(result.tradeoffs)
      ? (result.tradeoffs as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            tradeoff: typeof item.tradeoff === "string" ? item.tradeoff : "",
            recommendation:
              typeof item.recommendation === "string" ? item.recommendation : "",
          }))
      : [],
    risks: toArray(result.risks),
    nextSteps: toArray(result.nextSteps),
    openQuestions: toArray(result.openQuestions),
  };
}

export async function btRunArchitecture(
  input: BTArchitectureInput,
  context?: BTRunContext,
): Promise<BTArchitectureOutput> {
  if (!input.idea.trim()) throw new Error("A business idea or concept is required.");

  const fields = (input.fields ?? [])
    .filter((field) => field.label.trim().length > 0)
    .slice(0, BT_LIMITS.architectureFields);

  const fieldsBlock = fields
    .map((field) =>
      [
        `### ${field.label}`,
        `Guidance: ${field.guidance?.trim() || "(derive this)"}`,
        `Target length: ${btLengthWordsLabel(field.length)}`,
        field.value.trim() || "(derive this)",
      ].join("\n"),
    )
    .join("\n\n");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_ARCHITECTURE_SYSTEM,
      template: BT_ARCHITECTURE_TEMPLATE,
      input: { idea: input.idea },
      context,
      extraBlock: `## Template Fields\n\n${fieldsBlock}`,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: ARCHITECTURE_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 8000,
    });

    return normalize(result);
  } catch (error) {
    throw btNormalizeToolError("architecture", error);
  }
}

export interface BTArchitectureRefineResult {
  output: BTArchitectureOutput;
  changeSummary: string[];
}

export async function btRefineArchitecture(params: {
  output: BTArchitectureOutput;
  instruction: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  context?: BTRunContext;
}): Promise<BTArchitectureRefineResult> {
  const instruction = params.instruction.trim();
  if (!instruction) throw new Error("A refinement instruction is required.");

  try {
    const historyBlock = (params.history ?? [])
      .slice(-8)
      .map((message) => `${message.role === "user" ? "User" : "Assistant"}: ${message.content}`)
      .join("\n");

    const { system, user } = btBuildPrompt({
      baseSystem: BT_ARCHITECTURE_REFINE_SYSTEM,
      template: `Apply this refinement instruction to the current architecture:\n\n{{instruction}}`,
      input: { instruction },
      context: params.context,
      extraBlock: [
        `## Current Architecture\n\n${btStructuredToMarkdown(
          params.output as unknown as Record<string, unknown>,
        )}`,
        historyBlock ? `## Recent Refinement History\n\n${historyBlock}` : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: ARCHITECTURE_REFINE_SCHEMA,
      aiConfig: params.context?.aiConfig,
      temperature: params.context?.aiConfig?.temperature,
      maxToken: 8000,
    });

    return {
      output: normalize(result),
      changeSummary: toArray(result.changeSummary)
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
    };
  } catch (error) {
    throw btNormalizeToolError("architecture-refine", error);
  }
}
