"use server";

// BTGamer.Server.ts — game concept generation.

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_GAMER_SYSTEM,
  BT_GAMER_TEMPLATE,
  type BTGamerInput,
  type BTGamerOutput,
} from "./BTGamer.Prompt";

const stringArray = (description: string) => ({
  type: "array" as const,
  description,
  items: { type: "string" as const, description: "A single item." },
});

const GAMER_SCHEMA: HelixAISchemaOptions = {
  name: "bt_game_concept",
  description: "A game concept with core loop, mechanics, progression, MVP, and risks.",
  properties: {
    concept: { type: "string", description: "High-level game concept and hook." },
    coreLoop: { type: "string", description: "The moment-to-moment core loop." },
    mechanics: stringArray("Key mechanics."),
    progression: {
      type: "array",
      description: "Progression stages.",
      items: {
        type: "object",
        description: "A progression stage.",
        properties: {
          stage: { type: "string", description: "Stage name." },
          description: { type: "string", description: "What changes for the player." },
        },
      },
    },
    contentPlan: stringArray("Content plan."),
    mvp: stringArray("Minimum viable product scope."),
    risks: stringArray("Design and production risks."),
  },
};

function toArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export async function btRunGamer(
  input: BTGamerInput,
  context?: BTRunContext,
): Promise<BTGamerOutput> {
  if (!input.theme.trim() && !input.genre.trim()) {
    throw new Error("Provide a genre or theme.");
  }

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_GAMER_SYSTEM,
      template: BT_GAMER_TEMPLATE,
      input: input as unknown as Record<string, unknown>,
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: GAMER_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 5000,
    });

    return {
      concept: typeof result.concept === "string" ? result.concept : "",
      coreLoop: typeof result.coreLoop === "string" ? result.coreLoop : "",
      mechanics: toArray(result.mechanics),
      progression: Array.isArray(result.progression)
        ? (result.progression as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              stage: typeof item.stage === "string" ? item.stage : "",
              description:
                typeof item.description === "string" ? item.description : "",
            }))
        : [],
      contentPlan: toArray(result.contentPlan),
      mvp: toArray(result.mvp),
      risks: toArray(result.risks),
    };
  } catch (error) {
    throw btNormalizeToolError("gamer", error);
  }
}
