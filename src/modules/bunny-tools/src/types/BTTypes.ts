// BTTypes.ts — canonical, serializable domain model for Bunny Tools (BT).
//
// Everything declared here is plain data (strings, numbers, arrays, maps) so it
// can cross the client/server boundary of a Next.js server action without any
// class instances or functions.
//
// Two important deviations from the original plan draft, made deliberately:
//
// 1. AI settings. Helix's `HelixAIProviderSelector` persists via
//    `table.put({ key, provider, model })` — a full-row replace. If we stored
//    `temperature` on the same row, every provider change would silently wipe it.
//    So the settings row keeps exactly the `HelixAISettings` shape and the
//    advanced temperature lives in a separate `BTAdvancedSettings` row.
//
// 2. `BTSavedRun.starred`. IndexedDB keys cannot be booleans, so `starred` is a
//    numeric 0 | 1 flag that is safe to index.

import type { LucideIcon } from "lucide-react";
import type { HelixAIProvider } from "@/src/modules/helix/src/HelixConfig";
import type { HelixAISettings } from "@/src/modules/helix/src/HelixAITypes";

// ── Entity base ─────────────────────────────────────────────────────────────

/** Every persisted BT row extends this base. `id` is a uuidv7 string. */
export interface BTEntity {
  id: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

// ── Persistence marker for Dexie tables that are not entity-shaped ──────────

/** The universal AI settings row uses the Helix settings shape verbatim. */
export type BTAISettingsRow = HelixAISettings;

/** Dexie key for the singleton AI settings row. */
export const BT_AI_SETTINGS_KEY = "global";

/**
 * Advanced preferences that must NOT live on the AI settings row because
 * `HelixAIProviderSelector` replaces that entire row on every change.
 */
export interface BTAdvancedSettings {
  key: string; // singleton key, mirrors BT_AI_SETTINGS_KEY
  temperature?: number; // 0 – 2, optional run default
  updatedAt: string;
}

// ── Shared entities ────────────────────────────────────────────────────────

/** A reusable persona: system instructions + optional provider/model + skills. */
export interface BTAgent extends BTEntity {
  name: string;
  description?: string;
  instructions: string; // system persona
  provider?: HelixAIProvider; // optional override
  model?: string;
  skillIds: string[];
}

/** A reusable markdown instruction fragment attachable to tools and agents. */
export interface BTSkill extends BTEntity {
  name: string;
  description?: string;
  content: string; // markdown instruction fragment
}

/** How a variable's value is edited in the UI (absent = "text"). */
export type BTVariableType = "text" | "textarea" | "code";

/** A named `{{value}}` shared across tools. Secrets are masked in the UI. */
export interface BTVariable extends BTEntity {
  name: string; // ^[a-z][a-z0-9_]*$
  value: string;
  description?: string;
  secret?: boolean; // masked in UI; still local-only
  type?: BTVariableType; // editor hint; absent = "text"
}

/** Saved field arrangement for the Architecture Builder. */
export interface BTArchitectureTemplate extends BTEntity {
  name: string;
  fields: BTArchitectureField[];
}

export interface BTArchitectureField {
  id: string;
  label: string;
  hint?: string;
  guidance?: string;
  length?: BTLengthSetting;
}

/** Last-used agent/skills/variables/options for a single tool. */
export interface BTToolPreference extends BTEntity {
  toolId: string;
  agentId?: string;
  skillIds: string[];
  variableNames?: string[];
  options?: Record<string, unknown>;
}

// ── Output sections (custom tool renderers) ────────────────────────────────

/**
 * How a single output section's `content` should be interpreted.
 * Convention: `bubble`/`list` store newline-separated items; `json` stores a
 * `JSON.stringify(...)` payload; `markdown` stores markdown text.
 */
export type BTOutputContentType = "markdown" | "bubble" | "json" | "list";

export interface BTOutputSection {
  title: string;
  content: string;
  contentType: BTOutputContentType;
}

// ── Length controls ────────────────────────────────────────────────────────

export type BTLengthPreset = "small" | "medium" | "long" | "custom";

export interface BTLengthSetting {
  preset: BTLengthPreset;
  words?: number;
}

// ── UI preferences (favorites) ─────────────────────────────────────────────

/**
 * App-wide UI preferences. Kept in its own table because `advancedSettings`
 * rows are fully replaced by `setTemperature`, which would wipe this.
 */
export interface BTUiPreferences {
  key: string;
  favoriteToolIds: string[];
  updatedAt: string;
}

/** Dexie key for the singleton UI preferences row. */
export const BT_UI_PREFERENCES_KEY = "global";

// ── Saved outputs (BunnyToolsDataDB) ───────────────────────────────────────

export type BTSavedContentType =
  | "json"
  | "markdown"
  | "mermaid"
  | "csv"
  | "sql"
  | "text";

/** One retained revision of a tool output (used by refinement tools). */
export interface BTRunVersion {
  id: string;
  createdAt: string;
  label: string;
  instruction?: string;
  output: Record<string, unknown> | string;
}

/** An explicitly saved tool result. Only "Save to Library" writes this row. */
export interface BTSavedRun extends BTEntity {
  toolId: string;
  title: string;
  input: Record<string, unknown>;
  output: Record<string, unknown> | string;
  contentType: BTSavedContentType;
  agentId?: string;
  skillIds: string[];
  variableSnapshot?: Record<string, string>;
  provider?: string;
  model?: string;
  /** IndexedDB keys cannot be booleans — 1 = starred, 0 = not starred. */
  starred?: 0 | 1;
  tags?: string[]; // unindexed
  /** Optional retained output versions (non-indexed). */
  versions?: BTRunVersion[];
  currentVersionId?: string;
}

// ── Health records (BunnyToolsDataDB) ──────────────────────────────────────

export type BTHealthSex = "female" | "male" | "intersex" | "unknown";

export type BTHealthRecordKind =
  | "condition"
  | "medication"
  | "allergy"
  | "immunization"
  | "vital"
  | "lab"
  | "procedure"
  | "family-history"
  | "note"
  | "document";

export type BTHealthRecordStatus =
  | "active"
  | "resolved"
  | "historical"
  | "unknown";

export type BTConsultationStatus = "draft" | "completed";

/** A local patient profile. Records are always scoped by this id. */
export interface BTPatient extends BTEntity {
  displayName: string;
  dateOfBirth?: string; // YYYY-MM-DD
  sexAtBirth?: BTHealthSex;
  bloodType?: string;
  allergiesSummary?: string;
  notes?: string;
  color?: string;
  /** IndexedDB keys cannot be booleans — 1 = archived, 0 = active. */
  archived?: 0 | 1;
}

/** One EMR-style chart entry (problem, medication, allergy, lab, note…). */
export interface BTHealthRecord extends BTEntity {
  patientId: string;
  kind: BTHealthRecordKind;
  title: string;
  details?: string;
  status?: BTHealthRecordStatus;
  recordedAt: string; // YYYY-MM-DD
  source?: string;
  tags?: string[];
}

/** A saved AI-assisted consultation note attached to one patient chart. */
export interface BTConsultation extends BTEntity {
  patientId: string;
  encounterDate: string; // YYYY-MM-DD
  title: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  includedRecordIds: string[];
  includedChartSummary: boolean;
  deidentified: boolean;
  chartSnapshot?: string;
  status: BTConsultationStatus;
  provider?: string;
  model?: string;
  agentId?: string;
  skillIds: string[];
  searchTerms: string[];
}

// ── Decision journal (BunnyToolsDataDB) ────────────────────────────────────

export type BTDecisionStatus = "open" | "decided" | "reviewed";

export type BTDecisionVerdict = "yes" | "no" | "partly" | "too-early";

/**
 * A persisted decision from the Mental Model workspace. `input` and `output`
 * are stored as plain records (like `BTSavedRun`) so this domain type never
 * depends on a specific tool module.
 */
export interface BTDecisionRecord extends BTEntity {
  toolId: string;
  title: string;
  status: BTDecisionStatus;
  decisionDate: string; // ISO date (YYYY-MM-DD)
  reviewAt: string; // ISO date (YYYY-MM-DD)
  chosenOption?: string;
  confidence?: number;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  outcome?: string;
  wasRight?: BTDecisionVerdict;
  notes?: string;
}

// ── Runtime context passed from client → server ────────────────────────────

export interface BTAiConfig {
  provider?: HelixAIProvider;
  model?: string;
  temperature?: number;
}

/** Serializable snapshot of everything the server needs to compose a prompt. */
export interface BTRunContext {
  aiConfig?: BTAiConfig;
  agent?: { name: string; instructions: string };
  skills?: Array<{ name: string; content: string }>;
  variables?: Record<string, string>;
}

// ── Tool metadata registry (client-safe, no server imports) ────────────────

export type BTToolCategory =
  | "writing"
  | "analysis"
  | "engineering"
  | "planning"
  | "creative"
  | "personal";

export type BTToolMode = "structured" | "text" | "structured-chat";

export interface BTToolMeta {
  id: string; // "email", "diagram", ...
  name: string; // "BunnyToolEmail"
  shortName: string; // "Email"
  description: string;
  category: BTToolCategory;
  route: string; // "/modules/bunny-tools/email"
  icon: LucideIcon;
  accent: string; // tailwind gradient or hex pair
  mode: BTToolMode;
  supportsAgent: boolean;
  supportsSkills: boolean;
  supportsVariables: boolean;
  savedContentType: BTSavedContentType;
  supportsChat?: boolean;
}

// ── Prompt composition result ──────────────────────────────────────────────

export interface BTComposedPrompt {
  system: string;
  user: string;
  missingVariables: string[];
}
