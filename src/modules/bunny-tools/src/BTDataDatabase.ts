// BTDataDatabase.ts
//
// BTDataDatabase — local-first IndexedDB persistence for explicitly saved tool
// outputs. One table (`savedRuns`), one repository. Nothing else writes here.

import Dexie, { type Table } from "dexie";
import { configureBTDataMigrations } from "./BTDataMigration";
import { BTRepository } from "./BTRepository";
import type { BTSavedRun } from "./types/BTTypes";

export class BTDataDatabase extends Dexie {
  public savedRuns!: Table<BTSavedRun, string>;
  public savedRunsRepo: BTRepository<BTSavedRun>;

  constructor() {
    super("BunnyToolsDataDB");

    configureBTDataMigrations(this);

    this.savedRuns = this.table("savedRuns");
    this.savedRunsRepo = new BTRepository(this.savedRuns);
  }
}

/** Singleton saved-outputs database. Safe to import from client components. */
export const btDataDB = new BTDataDatabase();
