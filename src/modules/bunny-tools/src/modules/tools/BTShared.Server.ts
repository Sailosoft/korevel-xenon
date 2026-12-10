// BTShared.Server.ts — shared server-only prompt preparation and error
// normalization for every tool action.
//
// Not marked "use server": these are synchronous helpers consumed by the
// per-tool `*.Server.ts` modules. They never touch IndexedDB or the client.

import type { BTRunContext } from "../../types/BTTypes";
import {
  btComposePrompt,
  btFormatInputBlock,
  btJoinPrompt,
} from "../../btFunctions.prompt";

export interface BTBuildPromptParams {
  baseSystem: string;
  template: string;
  input: Record<string, unknown>;
  context?: BTRunContext;
  /** Extra labelled block appended to the user message. */
  extraBlock?: string;
}

/**
 * Compose the final system/user prompt for a tool run.
 *
 * - `{{tokens}}` render from primitive input values and shared variables.
 * - Missing shared variables throw before the AI call.
 * - The full input is appended as a readable block so complex fields survive.
 */
export function btBuildPrompt({
  baseSystem,
  template,
  input,
  context,
  extraBlock,
}: BTBuildPromptParams): { system: string; user: string } {
  const composed = btComposePrompt(
    baseSystem,
    template,
    context,
    btStringValues(input),
  );

  if (composed.missingVariables.length > 0) {
    throw new Error(
      `Missing required variables: ${composed.missingVariables
        .map((name) => `{{${name}}}`)
        .join(", ")}. Add them under Variables.`,
    );
  }

  const user = btJoinPrompt(
    composed.user,
    btFormatInputBlock(input),
    extraBlock,
  );

  return { system: composed.system, user };
}

/** Extract primitive input values for Handlebars token rendering. */
export function btStringValues(
  input: Record<string, unknown>,
): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(input)) {
    if (typeof value === "string") {
      values[key] = value;
    } else if (typeof value === "number" || typeof value === "boolean") {
      values[key] = String(value);
    } else if (Array.isArray(value)) {
      values[key] = value
        .filter((item) => typeof item === "string" || typeof item === "number")
        .join(", ");
    }
  }
  return values;
}

/** Normalize any thrown value into a clean, user-facing tool error. */
export function btNormalizeToolError(scope: string, error: unknown): Error {
  console.error(`[BunnyTools:${scope}]`, error);
  const message = error instanceof Error ? error.message : String(error);
  if (/missing required variables/i.test(message)) return new Error(message);
  if (/api key|unauthorized|401|403/i.test(message)) {
    return new Error(
      "The selected AI provider is not configured. Open AI Settings and choose a provider with a server-side key.",
    );
  }
  return new Error(message || "Generation failed. Please try again.");
}
