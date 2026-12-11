// BTDataDatabase.ts
//
// BTDataDatabase — local-first IndexedDB persistence for explicit user content:
// saved tool outputs (`savedRuns`), the decision journal (`decisions`), and the
// doctor health workspace (`patients`, `healthRecords`, `consultations`).
// Repositories are the only write path.

import Dexie, { type Table } from "dexie";
import { configureBTDataMigrations } from "./BTDataMigration";
import { BTRepository } from "./BTRepository";
import type {
  BTConsultation,
  BTDecisionRecord,
  BTHealthRecord,
  BTPatient,
  BTSavedRun,
} from "./types/BTTypes";

export class BTDataDatabase extends Dexie {
  public savedRuns!: Table<BTSavedRun, string>;
  public savedRunsRepo: BTRepository<BTSavedRun>;
  public decisions!: Table<BTDecisionRecord, string>;
  public decisionsRepo: BTRepository<BTDecisionRecord>;
  public patients!: Table<BTPatient, string>;
  public patientsRepo: BTRepository<BTPatient>;
  public healthRecords!: Table<BTHealthRecord, string>;
  public healthRecordsRepo: BTRepository<BTHealthRecord>;
  public consultations!: Table<BTConsultation, string>;
  public consultationsRepo: BTRepository<BTConsultation>;

  constructor() {
    super("BunnyToolsDataDB");

    configureBTDataMigrations(this);

    this.savedRuns = this.table("savedRuns");
    this.savedRunsRepo = new BTRepository(this.savedRuns);
    this.decisions = this.table("decisions");
    this.decisionsRepo = new BTRepository(this.decisions);
    this.patients = this.table("patients");
    this.patientsRepo = new BTRepository(this.patients);
    this.healthRecords = this.table("healthRecords");
    this.healthRecordsRepo = new BTRepository(this.healthRecords);
    this.consultations = this.table("consultations");
    this.consultationsRepo = new BTRepository(this.consultations);
  }
}

/** Singleton saved-outputs database. Safe to import from client components. */
export const btDataDB = new BTDataDatabase();
