// BTGeneration.Server.ts — the single Helix entry point for every Bunny Tools
// one-shot generation.
//
// Mirrors bunny-dev's BDGeneration.Server: it rehydrates the provider list from
// HELIX_AI_PROVIDERS, applies an optional provider/model override, and drives
// HelixAIService + HelixAISchemaService through structured/text output with
// JSON repair. Server-side keys never reach the UI.
//
// Every export in a "use server" module must be an async function, so the pure
// provider-precedence helper `btResolveAiConfig` lives in `btFunctions.ts`
// instead of here.

"use server";

import HelixAIService from "@/src/modules/helix/src/HelixAIService";
import HelixAISchemaService from "@/src/modules/helix/src/HelixAISchemaService";
import {
  HELIX_AI_PROVIDERS,
  type HelixAIConfig,
  type HelixAIProvider,
} from "@/src/modules/helix/src/HelixConfig";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";

export interface BTAIConfigOverride {
  provider?: string;
  model?: string;
}

export interface BTStructuredGenerateParams {
  system: string;
  user: string;
  schema: HelixAISchemaOptions;
  aiConfig?: BTAIConfigOverride;
  temperature?: number;
  /** Max output tokens. Defaults to Helix's 8000 when omitted. */
  maxToken?: number;
}

export interface BTTextGenerateParams {
  system: string;
  user: string;
  aiConfig?: BTAIConfigOverride;
  temperature?: number;
  maxToken?: number;
}

export interface BTDraftAgentResult {
  name: string;
  instructions: string;
  suggestedSkills: string[];
}

export interface BTDraftSkillResult {
  name: string;
  content: string;
}

export interface BTSuggestedVariable {
  name: string;
  description: string;
  sampleValue: string;
}

export interface BTSuggestVariablesResult {
  variables: BTSuggestedVariable[];
}

const AGENT_DRAFT_SCHEMA: HelixAISchemaOptions = {
  name: "bt_agent_draft",
  description: "A reusable AI agent persona drafted from a short description.",
  properties: {
    name: { type: "string", description: "Short human-readable agent name." },
    instructions: {
      type: "string",
      description:
        "Complete system instructions/persona in markdown, ready to use as an agent.",
    },
    suggestedSkills: {
      type: "array",
      description: "Names of reusable skills that would complement this agent.",
      items: { type: "string", description: "A short skill name." },
    },
  },
};

const SKILL_DRAFT_SCHEMA: HelixAISchemaOptions = {
  name: "bt_skill_draft",
  description: "A reusable markdown instruction fragment (skill).",
  properties: {
    name: { type: "string", description: "Short human-readable skill name." },
    content: {
      type: "string",
      description:
        "Markdown instructions describing the reusable technique or checklist.",
    },
  },
};

const VARIABLE_SUGGEST_SCHEMA: HelixAISchemaOptions = {
  name: "bt_variable_suggestions",
  description: "Suggested shared `{{name}}` variables for a tool or workflow.",
  properties: {
    variables: {
      type: "array",
      description: "Suggested variables.",
      items: {
        type: "object",
        description: "A single variable suggestion.",
        properties: {
          name: {
            type: "string",
            description: "Lowercase snake_case variable name (a-z, 0-9, _).",
          },
          description: {
            type: "string",
            description: "What the variable is used for.",
          },
          sampleValue: {
            type: "string",
            description: "A realistic sample value.",
          },
        },
      },
    },
  },
};

function resolveHelixService(aiConfig?: BTAIConfigOverride): HelixAIService {
  const activeProvider = (aiConfig?.provider || "default") as HelixAIProvider;
  const modelOverride = aiConfig?.model;

  const providers = HELIX_AI_PROVIDERS.map((p) => {
    if (p.provider === activeProvider && modelOverride) {
      return { ...p, model: modelOverride };
    }
    return p;
  });

  const helixConfig: HelixAIConfig = {
    activeProvider,
    providers: providers.length > 0 ? providers : HELIX_AI_PROVIDERS,
  };

  return new HelixAIService({
    config: { ai: helixConfig },
    aiSchema: new HelixAISchemaService(),
  });
}

function btNormalizeError(scope: string, error: unknown): Error {
  console.error(`[BTGeneration.Server] ${scope} failed:`, error);
  const message = error instanceof Error ? error.message : "Unknown error";
  if (/api key|unauthorized|401|403/i.test(message)) {
    return new Error(
      "The selected AI provider is not configured. Open AI Settings and choose a provider with a server-side key.",
    );
  }
  return new Error(`AI generation failed: ${message}`);
}

/**
 * Run a structured (JSON) generation through Helix with JSON repair.
 *
 * @throws A clean `Error` when the AI call fails or returns invalid output.
 */
export async function btGenerateStructured(
  params: BTStructuredGenerateParams,
): Promise<Record<string, unknown>> {
  const { system, user, schema, aiConfig, temperature, maxToken } = params;

  try {
    const ai = resolveHelixService(aiConfig);
    const result = await ai.doChatStructuredFallback<HelixAISchemaOptions>({
      system,
      user,
      schema,
      temperature,
      maxToken,
    });

    if (!result || typeof result !== "object") {
      throw new Error("AI returned an empty or invalid response. Please retry.");
    }

    return result as Record<string, unknown>;
  } catch (error) {
    throw btNormalizeError("Structured generation", error);
  }
}

/**
 * Run a plain-text generation through Helix.
 */
export async function btGenerateText(
  params: BTTextGenerateParams,
): Promise<string> {
  const { system, user, aiConfig, temperature, maxToken } = params;

  try {
    const ai = resolveHelixService(aiConfig);
    const result = await ai.doChat({
      system,
      user,
      temperature,
      maxToken,
    });

    if (!result || typeof result !== "string" || result.trim().length === 0) {
      throw new Error("AI returned an empty response. Please retry.");
    }

    return result;
  } catch (error) {
    throw btNormalizeError("Text generation", error);
  }
}

// ── AI-assisted authoring ───────────────────────────────────────────────────

/** Draft an agent persona (name, instructions, suggested skills). */
export async function btDraftAgent(params: {
  description: string;
  aiConfig?: BTAIConfigOverride;
  temperature?: number;
}): Promise<BTDraftAgentResult> {
  const result = await btGenerateStructured({
    system:
      "You design reusable AI agent personas. Write instructions that are specific, actionable, and structured in markdown with clear responsibilities, tone, constraints, and output expectations.",
    user: `Draft an agent from this description:\n\n${params.description}`,
    schema: AGENT_DRAFT_SCHEMA,
    aiConfig: params.aiConfig,
    temperature: params.temperature,
  });

  return {
    name: typeof result.name === "string" ? result.name : "New Agent",
    instructions:
      typeof result.instructions === "string" ? result.instructions : "",
    suggestedSkills: Array.isArray(result.suggestedSkills)
      ? result.suggestedSkills.filter(
          (item): item is string => typeof item === "string",
        )
      : [],
  };
}

/** Draft a reusable skill instruction fragment. */
export async function btDraftSkill(params: {
  description: string;
  aiConfig?: BTAIConfigOverride;
  temperature?: number;
}): Promise<BTDraftSkillResult> {
  const result = await btGenerateStructured({
    system:
      "You write reusable markdown instruction fragments (skills) that can be attached to AI agents and tools. Be concise, concrete, and checklist-oriented.",
    user: `Draft a skill from this description:\n\n${params.description}`,
    schema: SKILL_DRAFT_SCHEMA,
    aiConfig: params.aiConfig,
    temperature: params.temperature,
  });

  return {
    name: typeof result.name === "string" ? result.name : "New Skill",
    content: typeof result.content === "string" ? result.content : "",
  };
}

/** Suggest shared variables for a described workflow. */
export async function btSuggestVariables(params: {
  description: string;
  aiConfig?: BTAIConfigOverride;
  temperature?: number;
}): Promise<BTSuggestVariablesResult> {
  const result = await btGenerateStructured({
    system:
      "You suggest reusable local variables for AI prompts. Names must be lowercase snake_case and usable as Handlebars tokens like {{name}}.",
    user: `Suggest variables for this workflow:\n\n${params.description}`,
    schema: VARIABLE_SUGGEST_SCHEMA,
    aiConfig: params.aiConfig,
    temperature: params.temperature,
  });

  const variables = Array.isArray(result.variables)
    ? (result.variables as Array<Record<string, unknown>>)
        .filter((item) => item && typeof item === "object")
        .map((item) => ({
          name: typeof item.name === "string" ? item.name : "",
          description:
            typeof item.description === "string" ? item.description : "",
          sampleValue:
            typeof item.sampleValue === "string" ? item.sampleValue : "",
        }))
        .filter((item) => item.name.length > 0)
    : [];

  return { variables };
}
