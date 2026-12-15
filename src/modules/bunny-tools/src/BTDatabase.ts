// BTDatabase.ts
//
// BTDatabase — the local-first IndexedDB persistence layer for Bunny Tools app
// configuration.
//
// Bunny Tools talks to Dexie directly: no PhazeDB wrapper. Every table is a
// typed `Table<TRow, string>` with a matching generic BTRepository instance.
// Saved tool outputs live in a SEPARATE database (BTDataDatabase) so the
// "explicit save only" boundary is enforced at the storage layer.

import Dexie, { type Table } from "dexie";
import type { HelixAISettings } from "@/src/modules/helix/src/HelixAITypes";
import { configureBTMigrations } from "./BTMigration";
import { BTRepository } from "./BTRepository";
import type { BTVoiceSettings } from "./modules/voice/BTVoice.Types";
import type {
  BTAdvancedSettings,
  BTAgent,
  BTArchitectureTemplate,
  BTSkill,
  BTToolPreference,
  BTUiPreferences,
  BTVariable,
} from "./types/BTTypes";

export class BTDatabase extends Dexie {
  // ── AI configuration ────────────────────────────────────────────────────
  public aiSettings!: Table<HelixAISettings, string>;
  public advancedSettings!: Table<BTAdvancedSettings, string>;
  public voiceSettings!: Table<BTVoiceSettings, string>;

  // ── Shared entities ─────────────────────────────────────────────────────
  public agents!: Table<BTAgent, string>;
  public skills!: Table<BTSkill, string>;
  public variables!: Table<BTVariable, string>;

  // ── Tool configuration ──────────────────────────────────────────────────
  public architectureTemplates!: Table<BTArchitectureTemplate, string>;
  public toolPreferences!: Table<BTToolPreference, string>;

  // ── UI preferences ──────────────────────────────────────────────────────
  public uiPreferences!: Table<BTUiPreferences, string>;

  // ── Repositories ────────────────────────────────────────────────────────
  public agentsRepo: BTRepository<BTAgent>;
  public skillsRepo: BTRepository<BTSkill>;
  public variablesRepo: BTRepository<BTVariable>;
  public architectureTemplatesRepo: BTRepository<BTArchitectureTemplate>;
  public toolPreferencesRepo: BTRepository<BTToolPreference>;

  constructor() {
    super("BunnyToolsDB");

    configureBTMigrations(this);

    this.aiSettings = this.table("aiSettings");
    this.advancedSettings = this.table("advancedSettings");
    this.voiceSettings = this.table("voiceSettings");
    this.agents = this.table("agents");
    this.skills = this.table("skills");
    this.variables = this.table("variables");
    this.architectureTemplates = this.table("architectureTemplates");
    this.toolPreferences = this.table("toolPreferences");
    this.uiPreferences = this.table("uiPreferences");

    this.agentsRepo = new BTRepository(this.agents);
    this.skillsRepo = new BTRepository(this.skills);
    this.variablesRepo = new BTRepository(this.variables);
    this.architectureTemplatesRepo = new BTRepository(
      this.architectureTemplates,
    );
    this.toolPreferencesRepo = new BTRepository(this.toolPreferences);
  }
}

/** Singleton app-config database. Safe to import from client components. */
export const btDB = new BTDatabase();
