// BTMigration.ts
//
// Versioned Dexie schema for BunnyToolsDB (app configuration).
//
// Each `db.version(n).stores({...})` call is a sequential IndexedDB schema
// version. Dexie applies them in order so existing local databases upgrade
// without data loss.
//
// Notes:
// - `aiSettings` keeps the Helix settings shape (key/provider/model) because
//   HelixAIProviderSelector replaces the whole row on change. Temperature lives
//   in `advancedSettings` instead so it is never wiped.
// - `BTSavedRun.starred` is a numeric 0 | 1 (IndexedDB cannot index booleans).

import type Dexie from "dexie";

/**
 * Register every schema version on the given Dexie instance.
 *
 * Kept separate from BTDatabase so the store/index list is easy to read and a
 * new version is an isolated addition rather than an edit to the class body.
 */
export function configureBTMigrations(db: Dexie): void {
  // ── Version 1 — initial schema ───────────────────────────────────────────
  db.version(1).stores({
    // Universal AI provider/model singleton (key = "global")
    aiSettings: "key, provider, model",

    // Advanced preferences kept off the aiSettings row (key = "global")
    advancedSettings: "key",

    // Shared entities
    agents: "id, name, createdAt",
    skills: "id, name, createdAt",
    variables: "id, name, createdAt",

    // Tool-specific configuration
    architectureTemplates: "id, name, createdAt",
    toolPreferences: "id, toolId, createdAt",
  });

  // ── Version 2 — UI preferences (favorites) ───────────────────────────────
  // Favorites live in their own table (not `advancedSettings`) because the
  // temperature write fully replaces that row.
  db.version(2).stores({
    uiPreferences: "key",
  });

  // ── Version 3 — bunny-tools voice configuration ───────────────────────────
  db.version(3).stores({
    voiceSettings: "key",
  });
}
