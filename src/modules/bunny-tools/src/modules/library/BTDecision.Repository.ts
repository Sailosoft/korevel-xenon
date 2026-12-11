// BTDecision.Repository.ts — the only write/read helpers for the decision
// journal table. Keeping journal access here preserves the "explicit content
// only" boundary for `btDataDB`.

import { btDataDB } from "../../BTDataDatabase";
import type {
  BTDecisionRecord,
  BTDecisionStatus,
  BTDecisionVerdict,
} from "../../types/BTTypes";

export interface BTCreateDecisionParams {
  title: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  decisionDate: string;
  reviewAt: string;
  status?: BTDecisionStatus;
  confidence?: number;
  chosenOption?: string;
}

/** Add one decision to the journal explicitly. */
export async function btCreateDecision(
  params: BTCreateDecisionParams,
): Promise<BTDecisionRecord> {
  return btDataDB.decisionsRepo.create({
    toolId: "mental-model",
    title: params.title,
    status: params.status ?? "open",
    decisionDate: params.decisionDate,
    reviewAt: params.reviewAt,
    confidence: params.confidence,
    chosenOption: params.chosenOption,
    input: params.input,
    output: params.output,
  });
}

const STATUS_ORDER: Record<BTDecisionStatus, number> = {
  open: 0,
  decided: 1,
  reviewed: 2,
};

/** List decisions: active first, then by review date ascending. */
export async function btListDecisions(): Promise<BTDecisionRecord[]> {
  const rows = await btDataDB.decisionsRepo.list();
  return rows.sort((a, b) => {
    const statusDelta = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    if (statusDelta !== 0) return statusDelta;
    return a.reviewAt.localeCompare(b.reviewAt);
  });
}

/** Return one decision by id, or `undefined`. */
export async function btGetDecision(
  id: string,
): Promise<BTDecisionRecord | undefined> {
  return btDataDB.decisionsRepo.get(id);
}

/** Merge a patch into a decision. */
export async function btUpdateDecision(
  id: string,
  patch: Partial<BTDecisionRecord>,
): Promise<BTDecisionRecord | undefined> {
  return btDataDB.decisionsRepo.update(id, patch);
}

/** Mark a decision as made and record which option was chosen. */
export async function btMarkDecisionDecided(
  id: string,
  chosenOption: string,
): Promise<BTDecisionRecord | undefined> {
  return btDataDB.decisionsRepo.update(id, {
    status: "decided",
    chosenOption: chosenOption.trim() || undefined,
  });
}

export interface BTDecisionOutcomeParams {
  outcome: string;
  wasRight: BTDecisionVerdict;
  notes?: string;
}

/** Record how a decision turned out and close the review loop. */
export async function btSetDecisionOutcome(
  id: string,
  params: BTDecisionOutcomeParams,
): Promise<BTDecisionRecord | undefined> {
  return btDataDB.decisionsRepo.update(id, {
    status: "reviewed",
    outcome: params.outcome,
    wasRight: params.wasRight,
    notes: params.notes,
  });
}

/** Delete a decision from the journal. */
export async function btDeleteDecision(id: string): Promise<void> {
  await btDataDB.decisionsRepo.delete(id);
}
