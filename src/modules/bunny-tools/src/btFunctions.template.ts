// btFunctions.template.ts — Handlebars templating for Bunny Tools prompts.
//
// Client-safe and pure. Used to render `{{variable}}` tokens, detect which
// tokens a template needs, and report missing variables before a run starts.

import Handlebars from "handlebars";

const TOKEN_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;

/**
 * Detect every `{{name}}` token used by a template.
 * Returns a de-duplicated, sorted array of variable names.
 */
export function btFindTemplateTokens(template: string): string[] {
  const found = new Set<string>();
  for (const match of template.matchAll(TOKEN_PATTERN)) {
    const name = match[1];
    if (name) found.add(name);
  }
  return Array.from(found).sort();
}

/**
 * Render a Handlebars template with the supplied variables.
 *
 * Unknown tokens render as empty strings (Handlebars default). Callers that
 * need to block on missing variables should use {@link btMissingVariables}.
 * Errors are surfaced, never swallowed, so a malformed template is visible.
 */
export function btRenderTemplate(
  template: string,
  variables: Record<string, string>,
): string {
  try {
    const compiled = Handlebars.compile(template, { noEscape: true });
    return compiled(variables);
  } catch (error) {
    throw new Error(
      `Template rendering failed: ${
        error instanceof Error ? error.message : "unknown error"
      }`,
    );
  }
}

/**
 * Return the tokens a template needs that are absent or blank in `variables`.
 * Unknown tokens count as missing rather than being silently emptied.
 */
export function btMissingVariables(
  template: string,
  variables: Record<string, string>,
): string[] {
  return btFindTemplateTokens(template).filter((name) => {
    const value = variables[name];
    return value === undefined || value === null || String(value).trim() === "";
  });
}

/**
 * Render a template and report missing tokens in one pass.
 * Rendering still happens so the caller can show a preview when desired.
 */
export function btRenderTemplateChecked(
  template: string,
  variables: Record<string, string>,
): { rendered: string; missingVariables: string[] } {
  const missingVariables = btMissingVariables(template, variables);
  const rendered = btRenderTemplate(template, variables);
  return { rendered, missingVariables };
}

/**
 * Escape a value for safe inclusion inside a Handlebars template source.
 * Useful when a template is built from user-editable fields.
 */
export function btEscapeTemplateValue(value: string): string {
  return value.replace(/\{\{/g, "\\{\\{").replace(/\}\}/g, "\\}\\}");
}
