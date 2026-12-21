// btFunctions.ts — cross-cutting, client-safe pure helpers for Bunny Tools.
//
// No Dexie, no server imports, no React. Everything here is a pure function so
// it can run in the browser, in a server action, or in a unit test.

import type { BTToolMeta } from "./types/BTTypes";

// ── AI config precedence ───────────────────────────────────────────────────

export interface BTAiConfigLike {
  provider?: string;
  model?: string;
  temperature?: number;
}

export interface BTResolvedAiConfig {
  provider?: string;
  model?: string;
  temperature?: number;
}

/**
 * Resolve the effective AI config using the precedence:
 *   global AI settings → agent override → run/tool override
 *
 * Later sources win. Undefined fields never clobber earlier values, and an
 * `undefined` provider/model is left for Helix to fall back to `default`.
 */
export function btResolveAiConfig(
  globalConfig?: BTAiConfigLike | null,
  agentConfig?: BTAiConfigLike | null,
  runOverride?: BTAiConfigLike | null,
): BTResolvedAiConfig {
  const resolved: BTResolvedAiConfig = {};

  for (const source of [globalConfig, agentConfig, runOverride]) {
    if (!source) continue;
    if (source.provider !== undefined) resolved.provider = source.provider;
    if (source.model !== undefined) resolved.model = source.model;
    if (source.temperature !== undefined) {
      resolved.temperature = source.temperature;
    }
  }

  return resolved;
}

// ── Variable name validation ───────────────────────────────────────────────

/** Variable names must match `^[a-z][a-z0-9_]*$` so Handlebars can tokenize. */
export const BT_VARIABLE_NAME_PATTERN = /^[a-z][a-z0-9_]*$/;

export function btIsValidVariableName(name: string): boolean {
  return BT_VARIABLE_NAME_PATTERN.test(name);
}

/**
 * Normalize arbitrary text into a valid variable name.
 * Returns "" when nothing usable remains.
 */
export function btNormalizeVariableName(raw: string): string {
  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/^([0-9])/, "v_$1");

  return btIsValidVariableName(normalized) ? normalized : "";
}

// ── Generic small utilities ────────────────────────────────────────────────

/** Clamp a numeric value into an inclusive range. */
export function btClamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Truncate a string to `max` characters, appending an ellipsis when cut. */
export function btTruncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/** Create a filesystem-safe slug from a title. */
export function btSlugify(raw: string): string {
  return (
    raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "bunny-tools-output"
  );
}

/** Suggest a default saved-run title from a tool and its input. */
export function btDefaultRunTitle(
  tool: BTToolMeta,
  input: Record<string, unknown>,
): string {
  const candidates = ["title", "subject", "topic", "name", "idea", "tableName"];
  for (const key of candidates) {
    const value = input[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return `${tool.shortName}: ${btTruncate(value.trim(), 60)}`;
    }
  }
  const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
  return `${tool.shortName} — ${stamp}`;
}

// ── Input caps ─────────────────────────────────────────────────────────────

export const BT_LIMITS = {
  /** Default max characters per free-text field. */
  textField: 100_000,
  /** OCR and job posting are heavier prompts, so they get a tighter cap. */
  heavyTextField: 50_000,
  maxImages: 5,
  maxImageEdgePx: 1600,
  maxImageDataUrlBytes: 4 * 1024 * 1024,
  architectureFields: 20,
  decisionCriteria: 12,
  decisionOptions: 8,
  diagramNodes: 50,
  diagramEdges: 100,
  brainstormIdeas: 30,
  roadmapPhases: 12,
  mockDataRows: 200,
  gamerIdeas: 5,
  musicPoemSections: 12,
  customWordTarget: 2000,
  articleWords: 4000,
  worldRegions: 12,
  worldMarkers: 40,
  worldFeatures: 16,
  conversationTurns: 60,
  meetingActionItems: 50,
  extractorSections: 40,
  appEditorFileChars: 30_000,
  appEditorExcerptChars: 6000,
} as const;

/** Build a Gemini "start a chat with a prompt" deep link. */
export function btGeminiPromptUrl(prompt: string): string {
  return `https://gemini.google.com/app?prompt=${encodeURIComponent(prompt)}`;
}

/** Chrome extension required for Gemini to auto-submit the prompt query param. */
export const BT_GEMINI_PROMPT_EXTENSION_URL =
  "https://chromewebstore.google.com/detail/gemini-url-prompt/kdbgjkfdooaiompgeckjbegnnccchmma";

/** Build a Google search URL for a term (used by RoadMap chips). */
export function btGoogleSearchUrl(query: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

/**
 * Best-effort Google URL that can be embedded in an iframe.
 * The `igu=1` parameter is undocumented and may stop working; callers must
 * provide an external-link fallback.
 */
export function btGoogleEmbedSearchUrl(query: string): string {
  return `https://www.google.com/search?igu=1&q=${encodeURIComponent(query)}`;
}

// ── Error normalization ────────────────────────────────────────────────────

/** Convert any thrown value into a user-facing message. */
export function btErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error.trim()) return error;
  return "Something went wrong. Please try again.";
}

/** True when the message looks like a missing/invalid provider key. */
export function btIsProviderConfigError(message: string): boolean {
  return /not configured|api key|unauthorized|401|403/i.test(message);
}
