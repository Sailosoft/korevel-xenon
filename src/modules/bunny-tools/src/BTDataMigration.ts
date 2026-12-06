// BTDataMigration.ts
//
// Versioned Dexie schema for BunnyToolsDataDB (saved tool outputs).
//
// This database has exactly one table. It is kept separate from BunnyToolsDB so
// the "explicit save only" boundary is a hard storage boundary: nothing in the
// app can accidentally write a run while merely configuring a tool.
//
// `starred` is indexed as a numeric 0 | 1 because IndexedDB cannot index
// booleans. `tags` is intentionally unindexed (multi-entry arrays).

import type Dexie from "dexie";

/**
 * Register every schema version on the given Dexie instance.
 */
export function configureBTDataMigrations(db: Dexie): void {
  // ── Version 1 — initial schema ───────────────────────────────────────────
  db.version(1).stores({
    savedRuns: "id, toolId, createdAt, starred",
  });
}
