// btFunctions.prompt.ts — pure prompt composition for Bunny Tools.
//
// Client-safe: no Dexie, no server imports, no React. The server actions use
// the same helpers the UI uses to preview missing variables, so the run button
// and the server agree on what is required.

import type { BTComposedPrompt, BTRunContext } from "./types/BTTypes";
import { btRenderTemplateChecked } from "./btFunctions.template";

/**
 * Render a tool's user template with shared variables and compose the final
 * system prompt from the base system text, agent persona, and selected skills.
 *
 * `missingVariables` lists tokens present in the template but absent from the
 * supplied variable map. Tool input fields are appended separately (see
 * {@link btFormatInputBlock}) so they are never mistaken for variables.
 */
export function btComposePrompt(
  baseSystem: string,
  template: string,
  context?: BTRunContext | null,
  extraValues?: Record<string, string>,
): BTComposedPrompt {
  const variables = { ...(extraValues ?? {}), ...(context?.variables ?? {}) };
  const { rendered, missingVariables } = btRenderTemplateChecked(
    template,
    variables,
  );

  const provided = new Set(Object.keys(extraValues ?? {}));
  const unresolved = missingVariables.filter((name) => !provided.has(name));

  const systemParts: string[] = [baseSystem.trim()];

  if (context?.agent?.instructions?.trim()) {
    systemParts.push(
      `## Agent Persona\n\n${context.agent.instructions.trim()}`,
    );
  }

  if (context?.skills && context.skills.length > 0) {
    const skillBlocks = context.skills
      .filter((skill) => skill.content.trim().length > 0)
      .map((skill) => `### ${skill.name}\n\n${skill.content.trim()}`);
    if (skillBlocks.length > 0) {
      systemParts.push(`## Skills\n\n${skillBlocks.join("\n\n")}`);
    }
  }

  const sharedVariables = btFormatVariableBlock(variables);
  if (sharedVariables) systemParts.push(sharedVariables);

  return {
    system: systemParts.filter(Boolean).join("\n\n"),
    user: rendered.trim(),
    missingVariables: unresolved,
  };
}

/**
 * Format selected shared variables as a labelled context block.
 * Secret values are included because the run genuinely needs them; they are
 * never logged or persisted beyond the saved-run snapshot the user requests.
 */
export function btFormatVariableBlock(
  variables?: Record<string, string>,
): string {
  if (!variables) return "";
  const entries = Object.entries(variables).filter(
    ([, value]) => typeof value === "string" && value.trim().length > 0,
  );
  if (entries.length === 0) return "";

  const lines = entries.map(
    ([name, value]) => `- ${name}: ${btIndentValue(value.trim())}`,
  );
  return `## Shared Variables\n\n${lines.join("\n")}`;
}

/**
 * Format arbitrary tool input as a readable block appended to the user prompt.
 * Arrays become bullet lists; objects are JSON-encoded; empty values are
 * skipped so the prompt stays tight.
 */
export function btFormatInputBlock(
  input: Record<string, unknown>,
  title = "Input",
): string {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || value === null || value === "") continue;
    const label = btHumanizeKey(key);

    if (Array.isArray(value)) {
      const items = value
        .map((item) => btFormatScalar(item))
        .filter((item) => item.length > 0);
      if (items.length === 0) continue;
      lines.push(`### ${label}\n${items.map((item) => `- ${item}`).join("\n")}`);
      continue;
    }

    if (typeof value === "object") {
      lines.push(`### ${label}\n${JSON.stringify(value, null, 2)}`);
      continue;
    }

    const scalar = btFormatScalar(value);
    if (scalar.length === 0) continue;
    lines.push(`### ${label}\n${scalar}`);
  }

  if (lines.length === 0) return "";
  return `## ${title}\n\n${lines.join("\n\n")}`;
}

/** Join a composed prompt and an input block, skipping empty sections. */
export function btJoinPrompt(...parts: Array<string | undefined>): string {
  return parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part && part.length > 0))
    .join("\n\n");
}

function btFormatScalar(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (value === null || value === undefined) return "";
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function btIndentValue(value: string): string {
  return value.replace(/\n/g, "\n  ");
}

/** "jobDescription" / "job_description" → "Job Description". */
export function btHumanizeKey(key: string): string {
  return key
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (char) => char.toUpperCase());
}
