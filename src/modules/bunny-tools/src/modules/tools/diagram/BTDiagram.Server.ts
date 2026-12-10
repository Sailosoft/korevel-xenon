"use server";

// BTDiagram.Server.ts — description → structured diagram config.

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_DIAGRAM_SYSTEM,
  BT_DIAGRAM_TEMPLATE,
  type BTDiagramInput,
} from "./BTDiagram.Prompt";
import {
  btNormalizeDiagram,
  type BTDiagramConfig,
} from "./BTDiagram.Types";
import { BT_LIMITS } from "../../../btFunctions";

const DIAGRAM_SCHEMA: HelixAISchemaOptions = {
  name: "bt_diagram_config",
  description: "A structured diagram config with nodes and edges.",
  properties: {
    type: {
      type: "string",
      description: "One of: flowchart, sequence, class, er, state, mindmap.",
    },
    direction: {
      type: "string",
      description: "Layout direction: TB, TD, BT, RL, or LR.",
    },
    title: { type: "string", description: "A short diagram title." },
    nodes: {
      type: "array",
      description: "Diagram nodes.",
      items: {
        type: "object",
        description: "A single node.",
        properties: {
          id: { type: "string", description: "Unique short identifier." },
          label: { type: "string", description: "Human-readable label." },
          kind: {
            type: "string",
            description:
              "Semantic kind, e.g. process, decision, database, participant (empty when not relevant).",
          },
        },
      },
    },
    edges: {
      type: "array",
      description: "Directed edges between nodes.",
      items: {
        type: "object",
        description: "A single edge.",
        properties: {
          source: { type: "string", description: "Source node id." },
          target: { type: "string", description: "Target node id." },
          label: { type: "string", description: "Optional edge label." },
        },
      },
    },
  },
};

export async function btRunDiagram(
  input: BTDiagramInput,
  context?: BTRunContext,
): Promise<BTDiagramConfig> {
  if (!input.description.trim()) {
    throw new Error("A diagram description is required.");
  }

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_DIAGRAM_SYSTEM,
      template: BT_DIAGRAM_TEMPLATE,
      input: input as unknown as Record<string, unknown>,
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: DIAGRAM_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 4000,
    });

    const config = btNormalizeDiagram(
      result,
      BT_LIMITS.diagramNodes,
      BT_LIMITS.diagramEdges,
    );

    if (config.nodes.length === 0) {
      throw new Error("The model returned no diagram nodes. Try a more concrete description.");
    }

    return config;
  } catch (error) {
    throw btNormalizeToolError("diagram", error);
  }
}
