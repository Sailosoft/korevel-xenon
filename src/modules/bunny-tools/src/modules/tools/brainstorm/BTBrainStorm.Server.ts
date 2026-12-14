"use server";

// BTBrainStorm.Server.ts — clustered ideation.

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_BRAINSTORM_MODES,
  BT_BRAINSTORM_SYSTEM,
  BT_BRAINSTORM_TEMPLATE,
  type BTBrainStormInput,
  type BTBrainStormMode,
  type BTBrainStormOutput,
} from "./BTBrainStorm.Prompt";
import { BT_LIMITS } from "../../../btFunctions";

const BRAINSTORM_SCHEMA: HelixAISchemaOptions = {
  name: "bt_brainstorm",
  description: "Clustered ideas, wildcards, next experiments, and follow-ups.",
  properties: {
    themeClusters: {
      type: "array",
      description: "Idea clusters by theme.",
      items: {
        type: "object",
        description: "One cluster.",
        properties: {
          theme: { type: "string", description: "Theme name." },
          ideas: {
            type: "array",
            description: "Ideas in this cluster.",
            items: {
              type: "object",
              description: "One idea.",
              properties: {
                idea: { type: "string", description: "The idea." },
                rationale: { type: "string", description: "Why it could work." },
              },
            },
          },
        },
      },
    },
    wildcards: {
      type: "array",
      description: "Unconventional ideas.",
      items: {
        type: "object",
        description: "A wildcard idea.",
        properties: {
          idea: { type: "string", description: "The wildcard idea." },
          whyItMightWork: { type: "string", description: "Its surprising upside." },
        },
      },
    },
    nextExperiments: {
      type: "array",
      description: "Concrete next experiments.",
      items: {
        type: "object",
        description: "An experiment.",
        properties: {
          experiment: { type: "string", description: "The experiment." },
          successMetric: { type: "string", description: "How success is measured." },
          timebox: { type: "string", description: "Timebox for the experiment." },
          falsification: {
            type: "string",
            description: "Condition that proves the hypothesis wrong.",
          },
        },
      },
    },
    followUpPrompts: {
      type: "array",
      description: "Clickable next follow-up directions.",
      items: { type: "string", description: "A follow-up prompt." },
    },
  },
};

function toText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function btRunBrainStorm(
  input: BTBrainStormInput,
  context?: BTRunContext,
): Promise<BTBrainStormOutput> {
  if (!input.topic.trim()) throw new Error("A topic is required.");
  const ideaCount = Math.max(3, Math.min(BT_LIMITS.brainstormIdeas, input.ideaCount || 12));
  const mode = (input.mode ?? "divergent") as BTBrainStormMode;
  const modeConfig = BT_BRAINSTORM_MODES.find((item) => item.value === mode) ?? BT_BRAINSTORM_MODES[0];
  const steering = input.steeringNotes?.trim();
  const previous = input.previousIdeas?.trim();

  try {
    const extraBlocks = [
      `## Session Mode\n\n${modeConfig.label}: ${modeConfig.instruction}`,
      steering ? `## Steering Notes / Focus\n\n${steering}` : "",
      previous ? `## Prior Ideas / Output Context\n\n${previous}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const { system, user } = btBuildPrompt({
      baseSystem: BT_BRAINSTORM_SYSTEM,
      template: BT_BRAINSTORM_TEMPLATE,
      input: { topic: input.topic, constraints: input.constraints, ideaCount },
      context,
      extraBlock: extraBlocks,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: BRAINSTORM_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 6000,
    });

    const clusters = Array.isArray(result.themeClusters)
      ? (result.themeClusters as Array<Record<string, unknown>>)
          .filter((cluster) => cluster && typeof cluster === "object")
          .map((cluster) => ({
            theme: typeof cluster.theme === "string" ? cluster.theme : "Theme",
            ideas: Array.isArray(cluster.ideas)
              ? (cluster.ideas as Array<Record<string, unknown>>)
                  .filter((idea) => idea && typeof idea === "object")
                  .map((idea) => ({
                    idea: typeof idea.idea === "string" ? idea.idea : "",
                    rationale:
                      typeof idea.rationale === "string" ? idea.rationale : "",
                  }))
              : [],
          }))
      : [];

    let remaining = BT_LIMITS.brainstormIdeas;
    const cappedClusters = clusters.map((cluster) => {
      const ideas = cluster.ideas.slice(0, Math.max(0, remaining));
      remaining -= ideas.length;
      return { ...cluster, ideas };
    });

    return {
      themeClusters: cappedClusters,
      wildcards: Array.isArray(result.wildcards)
        ? (result.wildcards as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              idea: typeof item.idea === "string" ? item.idea : "",
              whyItMightWork:
                typeof item.whyItMightWork === "string" ? item.whyItMightWork : "",
            }))
        : [],
      nextExperiments: Array.isArray(result.nextExperiments)
        ? (result.nextExperiments as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              experiment: typeof item.experiment === "string" ? item.experiment : "",
              successMetric:
                typeof item.successMetric === "string" ? item.successMetric : "",
              timebox: toText(item.timebox) || undefined,
              falsification: toText(item.falsification) || undefined,
            }))
        : [],
      followUpPrompts: Array.isArray(result.followUpPrompts)
        ? result.followUpPrompts
            .filter((item): item is string => typeof item === "string")
            .map((item) => item.trim())
            .filter((item) => item.length > 0)
            .slice(0, 6)
        : [],
    };
  } catch (error) {
    throw btNormalizeToolError("brainstorm", error);
  }
}
