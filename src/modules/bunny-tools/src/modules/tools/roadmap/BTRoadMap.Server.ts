"use server";

// BTRoadMap.Server.ts — phased learning / career roadmap.

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_ROADMAP_SYSTEM,
  BT_ROADMAP_TEMPLATE,
  type BTRoadMapInput,
  type BTRoadMapOutput,
} from "./BTRoadMap.Prompt";
import { BT_LIMITS } from "../../../btFunctions";

const stringArray = (description: string) => ({
  type: "array" as const,
  description,
  items: { type: "string" as const, description: "A single item." },
});

const ROADMAP_SCHEMA: HelixAISchemaOptions = {
  name: "bt_roadmap",
  description: "A phased learning or career roadmap.",
  properties: {
    summary: { type: "string", description: "Short roadmap summary." },
    skills: stringArray("Skills to build."),
    phases: {
      type: "array",
      description: "Ordered phases.",
      items: {
        type: "object",
        description: "One phase.",
        properties: {
          name: { type: "string", description: "Phase name." },
          duration: { type: "string", description: "Realistic duration." },
          goals: stringArray("Goals for the phase."),
          milestones: stringArray("Measurable milestones."),
          actionItems: stringArray("Concrete action items."),
          practiceProjects: stringArray("Practice projects."),
        },
      },
    },
    habits: stringArray("Habits that support progress."),
    resources: stringArray("Resource suggestions."),
  },
};

function toArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export async function btRunRoadMap(
  input: BTRoadMapInput,
  context?: BTRunContext,
): Promise<BTRoadMapOutput> {
  if (!input.idea.trim()) throw new Error("A subject or idea is required.");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_ROADMAP_SYSTEM,
      template: BT_ROADMAP_TEMPLATE,
      input: input as unknown as Record<string, unknown>,
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: ROADMAP_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 6000,
    });

    return {
      summary: typeof result.summary === "string" ? result.summary : "",
      skills: toArray(result.skills),
      phases: Array.isArray(result.phases)
        ? (result.phases as Array<Record<string, unknown>>)
            .filter((phase) => phase && typeof phase === "object")
            .slice(0, BT_LIMITS.roadmapPhases)
            .map((phase) => ({
              name: typeof phase.name === "string" ? phase.name : "Phase",
              duration: typeof phase.duration === "string" ? phase.duration : "",
              goals: toArray(phase.goals),
              milestones: toArray(phase.milestones),
              actionItems: toArray(phase.actionItems),
              practiceProjects: toArray(phase.practiceProjects),
            }))
        : [],
      habits: toArray(result.habits),
      resources: toArray(result.resources),
    };
  } catch (error) {
    throw btNormalizeToolError("roadmap", error);
  }
}
