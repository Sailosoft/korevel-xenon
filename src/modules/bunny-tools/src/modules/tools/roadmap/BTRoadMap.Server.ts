"use server";

// BTRoadMap.Server.ts — phased learning / career roadmap.

import {
  btGenerateStructured,
  btGenerateText,
} from "../../generation/BTGeneration.Server";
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

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

interface BTRoadmapAiConfig {
  provider?: string;
  model?: string;
}

export interface BTRoadmapSuggestInput {
  idea: string;
  currentLevel: string;
  aiConfig?: BTRoadmapAiConfig;
  temperature?: number;
}

export interface BTRoadmapSuggestResult {
  timeBudget: string;
  targetGoal: string;
  currentLevel: string;
}

const SUGGEST_SCHEMA: HelixAISchemaOptions = {
  name: "bt_roadmap_suggest",
  description: "Suggested roadmap parameters derived from an idea.",
  properties: {
    timeBudget: {
      type: "string",
      description: "A realistic weekly time budget, e.g. '8 hours/week for 6 months'.",
    },
    targetGoal: {
      type: "string",
      description: "A concrete, measurable target goal.",
    },
    currentLevel: {
      type: "string",
      description: "Best-fit current level: Beginner, Intermediate, Advanced, or Expert.",
    },
  },
};

/** Suggest time budget / target goal / current level from the idea. */
export async function btSuggestRoadmapInputs(
  params: BTRoadmapSuggestInput,
): Promise<BTRoadmapSuggestResult> {
  if (!params.idea.trim()) {
    throw new Error("Describe the idea first so the assistant has context.");
  }

  try {
    const result = await btGenerateStructured({
      system:
        "You help learners set realistic roadmap parameters. Be concrete and conservative about time. Choose a current level from Beginner, Intermediate, Advanced, or Expert.",
      user: `Idea / field: ${params.idea}\nCurrent level (if known): ${params.currentLevel || "unknown"}\nSuggest a realistic time budget, a measurable target goal, and the best-fit current level.`,
      schema: SUGGEST_SCHEMA,
      aiConfig: params.aiConfig,
      temperature: params.temperature,
      maxToken: 600,
    });

    return {
      timeBudget: asString(result.timeBudget),
      targetGoal: asString(result.targetGoal),
      currentLevel: asString(result.currentLevel),
    };
  } catch (error) {
    throw btNormalizeToolError("roadmap-suggest", error);
  }
}

export interface BTExpandHabitParams {
  habit: string;
  theme?: string;
  aiConfig?: BTRoadmapAiConfig;
  temperature?: number;
}

/** Expand a habit into a 300–500 word markdown explainer. */
export async function btExpandHabit(
  params: BTExpandHabitParams,
): Promise<string> {
  if (!params.habit.trim()) throw new Error("A habit is required.");

  try {
    return await btGenerateText({
      system:
        "You are a supportive habit coach. Explain a habit clearly and practically in markdown: why it matters, how to start small, a weekly cadence, common pitfalls, and how to measure progress. Keep it between 300 and 500 words.",
      user: `Habit: ${params.habit}${params.theme ? `\nRoadmap context: ${params.theme}` : ""}`,
      aiConfig: params.aiConfig,
      temperature: params.temperature,
      maxToken: 1200,
    });
  } catch (error) {
    throw btNormalizeToolError("roadmap-habit", error);
  }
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
