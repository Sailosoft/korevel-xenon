"use server";

import {
  btGenerateStructured,
  btGenerateText,
} from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_PROMPT_REFINE_SYSTEM,
  BT_PROMPT_REFINER_SYSTEM,
  BT_PROMPT_REFINER_TEMPLATE,
  type BTPromptRefinerInput,
  type BTPromptRefinerOutput,
} from "./BTPromptRefiner.Prompt";

const stringArray = (description: string) => ({
  type: "array" as const,
  description,
  items: { type: "string" as const, description: "A single item." },
});

const PROMPT_REFINER_SCHEMA: HelixAISchemaOptions = {
  name: "bt_prompt_refiner",
  description: "A refined prompt with change notes and suggestions.",
  properties: {
    prompt: { type: "string", description: "The complete refined prompt." },
    changes: stringArray("Concise list of changes made."),
    suggestions: stringArray("Optional next refinement suggestions."),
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

export async function btRunPromptRefiner(
  input: BTPromptRefinerInput,
  context?: BTRunContext,
): Promise<BTPromptRefinerOutput> {
  if (!input.initialPrompt.trim()) throw new Error("An initial prompt is required.");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_PROMPT_REFINER_SYSTEM,
      template: BT_PROMPT_REFINER_TEMPLATE,
      input: {
        initialPrompt: input.initialPrompt,
        goal: input.goal,
        targetModel: input.targetModel,
        constraints: input.constraints,
      },
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: PROMPT_REFINER_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 4500,
    });

    return {
      prompt: toText(result.prompt),
      changes: toArray(result.changes),
      suggestions: toArray(result.suggestions),
    };
  } catch (error) {
    throw btNormalizeToolError("prompt-refiner", error);
  }
}

export async function btRefinePrompt(params: {
  currentPrompt: string;
  instruction: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  context?: BTRunContext;
}): Promise<BTPromptRefinerOutput> {
  const instruction = params.instruction.trim();
  if (!instruction) throw new Error("A refinement instruction is required.");

  try {
    const historyBlock = (params.history ?? [])
      .slice(-8)
      .map((message) => `${message.role === "user" ? "User" : "Assistant"}: ${message.content}`)
      .join("\n");

    const { system, user } = btBuildPrompt({
      baseSystem: BT_PROMPT_REFINE_SYSTEM,
      template: `Apply this instruction to the current prompt:\n\n{{instruction}}`,
      input: { instruction },
      context: params.context,
      extraBlock: [
        `## Current Prompt\n\n${params.currentPrompt}`,
        historyBlock ? `## Recent Refinement History\n\n${historyBlock}` : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: PROMPT_REFINER_SCHEMA,
      aiConfig: params.context?.aiConfig,
      temperature: params.context?.aiConfig?.temperature,
      maxToken: 4500,
    });

    return {
      prompt: toText(result.prompt),
      changes: toArray(result.changes),
      suggestions: toArray(result.suggestions),
    };
  } catch (error) {
    throw btNormalizeToolError("prompt-refiner-refine", error);
  }
}

export async function btEvaluatePromptCandidate(params: {
  prompt: string;
  testInput: string;
  context?: BTRunContext;
}): Promise<{ output: string }> {
  const prompt = params.prompt.trim();
  const testInput = params.testInput.trim();
  if (!prompt) throw new Error("A prompt is required.");
  if (!testInput) throw new Error("A test input is required.");

  try {
    const output = await btGenerateText({
      system: prompt,
      user: testInput,
      aiConfig: params.context?.aiConfig,
      temperature: params.context?.aiConfig?.temperature,
      maxToken: 3000,
    });
    return { output };
  } catch (error) {
    throw btNormalizeToolError("prompt-refiner-studio", error);
  }
}
