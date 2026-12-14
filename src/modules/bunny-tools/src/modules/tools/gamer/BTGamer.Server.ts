"use server";

// BTGamer.Server.ts — one or more distinct game concepts.

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_GAMER_SYSTEM,
  BT_GAMER_TEMPLATE,
  type BTGamerDetail,
  type BTGamerIdeaConcept,
  type BTGamerInput,
  type BTGamerOutput,
} from "./BTGamer.Prompt";
import { btClamp, BT_LIMITS } from "../../../btFunctions";

const stringArray = (description: string) => ({
  type: "array" as const,
  description,
  items: { type: "string" as const, description: "A single item." },
});

const detailArray = (description: string) => ({
  type: "array" as const,
  description,
  items: {
    type: "object" as const,
    description: "An item with a short name and a one-sentence description.",
    properties: {
      name: { type: "string" as const, description: "Short label." },
      description: {
        type: "string" as const,
        description: "One-sentence description of the item.",
      },
    },
  },
});

const GAMER_SCHEMA: HelixAISchemaOptions = {
  name: "bt_game_concepts",
  description: "One or more distinct game concepts.",
  properties: {
    ideas: {
      type: "array",
      description: "Distinct game concepts.",
      items: {
        type: "object",
        description: "A complete game concept.",
        properties: {
          concept: {
            type: "string",
            description: "High-level game concept and hook.",
          },
          coreLoop: {
            type: "string",
            description: "The moment-to-moment core loop.",
          },
          mechanics: detailArray("Key mechanics, each with a short description."),
          progression: {
            type: "array",
            description: "Progression stages.",
            items: {
              type: "object",
              description: "A progression stage.",
              properties: {
                stage: { type: "string", description: "Stage name." },
                description: {
                  type: "string",
                  description: "What changes for the player.",
                },
              },
            },
          },
          contentPlan: stringArray("Content plan."),
          mvp: detailArray("Minimum viable product scope, each with a description."),
          risks: detailArray("Design and production risks, each with a description."),
          geminiPrompt: {
            type: "string",
            description:
              "A ready-to-paste prompt starting with 'Generate a playable video game...' describing this concept for another AI.",
          },
        },
      },
    },
  },
};

function toArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

/**
 * Normalize mechanics/MVP/risks into `{ name, description }` items. Legacy or
 * plain-string responses are lifted into items with an empty description so the
 * UI still renders them.
 */
function toDetails(value: unknown): BTGamerDetail[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item): BTGamerDetail | null => {
      if (typeof item === "string") {
        return item.trim() ? { name: item.trim(), description: "" } : null;
      }
      if (item && typeof item === "object") {
        const record = item as Record<string, unknown>;
        const name =
          typeof record.name === "string"
            ? record.name
            : typeof record.title === "string"
              ? record.title
              : "";
        const description =
          typeof record.description === "string" ? record.description : "";
        if (!name.trim() && !description.trim()) return null;
        return { name: name.trim(), description: description.trim() };
      }
      return null;
    })
    .filter((item): item is BTGamerDetail => item !== null);
}

function normalizeIdea(
  item: Record<string, unknown>,
): BTGamerIdeaConcept {
  return {
    concept: typeof item.concept === "string" ? item.concept : "",
    coreLoop: typeof item.coreLoop === "string" ? item.coreLoop : "",
    mechanics: toDetails(item.mechanics),
    progression: Array.isArray(item.progression)
      ? (item.progression as Array<Record<string, unknown>>)
          .filter((entry) => entry && typeof entry === "object")
          .map((entry) => ({
            stage: typeof entry.stage === "string" ? entry.stage : "",
            description:
              typeof entry.description === "string" ? entry.description : "",
          }))
      : [],
    contentPlan: toArray(item.contentPlan),
    mvp: toDetails(item.mvp),
    risks: toDetails(item.risks),
    geminiPrompt:
      typeof item.geminiPrompt === "string" && item.geminiPrompt.trim()
        ? item.geminiPrompt.trim()
        : undefined,
  };
}

export async function btRunGamer(
  input: BTGamerInput,
  context?: BTRunContext,
): Promise<BTGamerOutput> {
  if (!input.theme.trim() && !input.genre.trim()) {
    throw new Error("Provide a genre or theme.");
  }

  const ideaCount = btClamp(input.ideaCount || 1, 1, BT_LIMITS.gamerIdeas);

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_GAMER_SYSTEM,
      template: BT_GAMER_TEMPLATE,
      input: {
        genre: input.genre,
        theme: input.theme,
        audience: input.audience,
        constraints: input.constraints,
        scope: input.scope,
        ideaCount,
      },
      context,
      extraBlock: `## Requested Ideas\n\nGenerate ${ideaCount} distinct concept(s).`,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: GAMER_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: Math.min(8000, 2000 + ideaCount * 1200),
    });

    let ideas: BTGamerIdeaConcept[] = Array.isArray(result.ideas)
      ? (result.ideas as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .slice(0, ideaCount)
          .map(normalizeIdea)
      : [];

    // Legacy-safe: an older single-concept response still yields one idea.
    if (ideas.length === 0 && typeof result.concept === "string") {
      ideas = [normalizeIdea(result)];
    }

    return { ideas };
  } catch (error) {
    throw btNormalizeToolError("gamer", error);
  }
}
