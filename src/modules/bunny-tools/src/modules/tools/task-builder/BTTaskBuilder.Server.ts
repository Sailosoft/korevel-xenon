"use server";

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_TASK_BUILDER_SYSTEM,
  BT_TASK_BUILDER_TEMPLATE,
  type BTTaskBuilderInput,
  type BTTaskBuilderOutput,
} from "./BTTaskBuilder.Prompt";
import { BT_LIMITS } from "../../../btFunctions";

const stringArray = (description: string) => ({
  type: "array" as const,
  description,
  items: { type: "string" as const, description: "A single item." },
});

const TASK_SCHEMA: HelixAISchemaOptions = {
  name: "bt_task_builder",
  description: "An actionable task plan with steps, checklist, risks, and done criteria.",
  properties: {
    title: { type: "string", description: "Task title." },
    summary: { type: "string", description: "Short summary of the task." },
    assumptions: stringArray("Assumptions made."),
    steps: {
      type: "array",
      description: "Ordered steps.",
      items: {
        type: "object",
        description: "One step.",
        properties: {
          order: { type: "number", description: "Step order starting at 1." },
          action: { type: "string", description: "The action to take." },
          details: { type: "string", description: "Supporting detail." },
          doneWhen: { type: "string", description: "How to know the step is done." },
          owner: { type: "string", description: "Optional owner/role." },
          estimate: { type: "string", description: "Optional effort estimate." },
        },
      },
    },
    checklist: stringArray("Short checkable checklist."),
    risks: stringArray("Risks or blockers."),
    openQuestions: stringArray("Questions to clarify."),
    definitionOfDone: stringArray("Definition of done."),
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

export async function btRunTaskBuilder(
  input: BTTaskBuilderInput,
  context?: BTRunContext,
): Promise<BTTaskBuilderOutput> {
  if (!input.inquiry.trim()) throw new Error("Describe the inquiry or goal.");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_TASK_BUILDER_SYSTEM,
      template: BT_TASK_BUILDER_TEMPLATE,
      input: {
        inquiry: input.inquiry,
        context: input.context,
        constraints: input.constraints,
        desiredOutcome: input.desiredOutcome,
        deadline: input.deadline,
      },
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: TASK_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 5500,
    });

    const steps = Array.isArray(result.steps)
      ? (result.steps as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item, index) => ({
            order:
              typeof item.order === "number" && Number.isFinite(item.order)
                ? item.order
                : index + 1,
            action: toText(item.action) || `Step ${index + 1}`,
            details: toText(item.details),
            doneWhen: toText(item.doneWhen),
            owner: toText(item.owner) || undefined,
            estimate: toText(item.estimate) || undefined,
          }))
          .sort((a, b) => a.order - b.order)
          .slice(0, 40)
      : [];

    return {
      title: toText(result.title) || "Task plan",
      summary: toText(result.summary),
      assumptions: toArray(result.assumptions).slice(0, 15),
      steps,
      checklist: toArray(result.checklist).slice(0, BT_LIMITS.meetingActionItems),
      risks: toArray(result.risks).slice(0, 20),
      openQuestions: toArray(result.openQuestions).slice(0, 20),
      definitionOfDone: toArray(result.definitionOfDone).slice(0, 20),
    };
  } catch (error) {
    throw btNormalizeToolError("task-builder", error);
  }
}
