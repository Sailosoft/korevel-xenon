// BTDataMigration.ts
//
// Versioned Dexie schema for BunnyToolsDataDB (saved tool outputs + decisions).
//
// This database holds explicit user content only: saved runs and the Mental
// Model decision journal. It is kept separate from BunnyToolsDB so the
// "explicit save only" boundary is a hard storage boundary: nothing in the app
// can accidentally write user content while merely configuring a tool.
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

  // ── Version 2 — decision journal ─────────────────────────────────────────
  // `reviewAt` and `status` are indexed so the workspace can surface due
  // decisions without scanning the whole table.
  db.version(2).stores({
    decisions: "id, toolId, status, reviewAt, createdAt, updatedAt",
  });

  // ── Version 3 — health records workspace ─────────────────────────────────
  // Additive only: existing saved runs and decisions are untouched. Every
  // health row is scoped to a patient. Search terms are not indexed because
  // they are stored as an array.
  db.version(3).stores({
    patients: "id, displayName, archived, createdAt, updatedAt",
    healthRecords: "id, patientId, kind, recordedAt, createdAt, updatedAt",
    consultations: "id, patientId, status, encounterDate, createdAt, updatedAt",
  });
}
