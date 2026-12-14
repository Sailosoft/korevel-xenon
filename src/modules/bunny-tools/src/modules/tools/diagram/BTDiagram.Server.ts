"use server";

// BTDiagram.Server.ts — description → structured diagram collection.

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
  btDiagramComplexity,
  btNormalizeDiagram,
  type BTDiagramCollection,
  type BTDiagramConfig,
} from "./BTDiagram.Types";
import { BT_LIMITS } from "../../../btFunctions";

const diagramItemSchema = {
  type: "object" as const,
  description: "One complete diagram.",
  properties: {
    type: {
      type: "string" as const,
      description: "One of: flowchart, sequence, class, er, state, mindmap.",
    },
    direction: {
      type: "string" as const,
      description: "Layout direction: TB, TD, BT, RL, or LR.",
    },
    title: { type: "string" as const, description: "A short diagram title." },
    nodes: {
      type: "array" as const,
      description: "Diagram nodes.",
      items: {
        type: "object" as const,
        description: "A single node.",
        properties: {
          id: { type: "string" as const, description: "Unique short identifier." },
          label: { type: "string" as const, description: "Human-readable label." },
          kind: {
            type: "string" as const,
            description:
              "Semantic kind, e.g. process, decision, database, participant (empty when not relevant).",
          },
        },
      },
    },
    edges: {
      type: "array" as const,
      description: "Directed edges between nodes.",
      items: {
        type: "object" as const,
        description: "A single edge.",
        properties: {
          source: { type: "string" as const, description: "Source node id." },
          target: { type: "string" as const, description: "Target node id." },
          label: { type: "string" as const, description: "Optional edge label." },
        },
      },
    },
  },
};

const DIAGRAM_SCHEMA: HelixAISchemaOptions = {
  name: "bt_diagram_config",
  description:
    "One or more structured diagrams with nodes, edges, and process titles.",
  properties: {
    diagrams: {
      type: "array",
      description:
        "One diagram normally; one per distinct process when process splitting is requested.",
      items: diagramItemSchema,
    },
  },
};

export async function btRunDiagram(
  input: BTDiagramInput,
  context?: BTRunContext,
): Promise<BTDiagramCollection> {
  if (!input.description.trim()) {
    throw new Error("A diagram description is required.");
  }

  const complexity = btDiagramComplexity(input.complexity);
  const maxNodes = Math.min(complexity.maxNodes, BT_LIMITS.diagramNodes);
  const maxEdges = Math.min(complexity.maxEdges, BT_LIMITS.diagramEdges);
  const splitProcesses = Boolean(input.splitProcesses);

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_DIAGRAM_SYSTEM,
      template: BT_DIAGRAM_TEMPLATE,
      input: {
        description: input.description,
        diagramType: input.diagramType,
        direction: input.direction,
        complexity: complexity.instruction,
        splitProcesses: splitProcesses ? "true" : "false",
      },
      context,
      extraBlock: splitProcesses
        ? "## Process splits\nIdentify each distinct process in the description and return a separate diagram for each process with its own title."
        : undefined,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: DIAGRAM_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: splitProcesses ? 8000 : 4000,
    });

    const rawDiagrams = Array.isArray(result.diagrams)
      ? (result.diagrams as Array<Record<string, unknown>>)
      : result.nodes
        ? [result]
        : [];

    const diagrams: BTDiagramConfig[] = rawDiagrams
      .filter((item) => item && typeof item === "object")
      .map((item) => btNormalizeDiagram(item, maxNodes, maxEdges))
      .map((config) => ({
        ...config,
        type: (input.diagramType as BTDiagramConfig["type"]) ?? config.type,
        direction:
          (input.direction as BTDiagramConfig["direction"]) ?? config.direction,
      }))
      .filter((config) => config.nodes.length > 0)
      .slice(0, splitProcesses ? 8 : 1);

    if (diagrams.length === 0) {
      throw new Error(
        "The model returned no diagram nodes. Try a more concrete description.",
      );
    }

    return { diagrams };
  } catch (error) {
    throw btNormalizeToolError("diagram", error);
  }
}
