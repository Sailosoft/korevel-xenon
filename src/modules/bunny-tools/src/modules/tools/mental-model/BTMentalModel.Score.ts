// BTMentalModel.Score.ts — pure weighted scoring for the decision matrix.
//
// Criteria carry integer weights (1–5) chosen by the user; the model returns a
// 0–10 score per option per criterion. The weighted score is
// `Σ(score · weight) / Σ(weight)` on a 0–10 scale. Everything here is pure so
// the matrix can re-rank live in the browser and stay unit-testable.

import type {
  BTDecisionCriterion,
  BTMentalModelOption,
} from "./BTMentalModel.Prompt";

const MIN_WEIGHT = 1;
const MAX_WEIGHT = 5;
const MIN_SCORE = 0;
const MAX_SCORE = 10;

/** Normalize a criterion label for tolerant matching. */
export function btNormalizeCriterionLabel(label: string): string {
  return label.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Clamp a weight into the supported 1–5 range. */
export function btClampWeight(weight: number): number {
  if (!Number.isFinite(weight)) return MIN_WEIGHT;
  return Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, Math.round(weight)));
}

/** Clamp a criterion score into the supported 0–10 range. */
export function btClampScore(score: number): number {
  if (!Number.isFinite(score)) return MIN_SCORE;
  return Math.min(MAX_SCORE, Math.max(MIN_SCORE, score));
}

export interface BTDecisionOptionScore {
  weightSum: number;
  scoreSum: number;
  matched: number;
  weighted: number | null;
}

/** Score one option against the criteria. Unmatched criteria are skipped. */
export function btScoreOption(
  criteria: BTDecisionCriterion[],
  option: BTMentalModelOption,
): BTDecisionOptionScore {
  const scores = option.criterionScores ?? [];
  if (scores.length === 0 || criteria.length === 0) {
    return { weightSum: 0, scoreSum: 0, matched: 0, weighted: null };
  }

  const byLabel = new Map(
    criteria.map((criterion) => [
      btNormalizeCriterionLabel(criterion.label),
      criterion,
    ]),
  );

  let weightSum = 0;
  let scoreSum = 0;
  let matched = 0;

  scores.forEach((entry, index) => {
    const criterion =
      byLabel.get(btNormalizeCriterionLabel(entry.criterion)) ?? criteria[index];
    if (!criterion) return;
    const weight = btClampWeight(criterion.weight);
    weightSum += weight;
    scoreSum += btClampScore(entry.score) * weight;
    matched += 1;
  });

  return {
    weightSum,
    scoreSum,
    matched,
    weighted: weightSum === 0 ? null : scoreSum / weightSum,
  };
}

export interface BTRankedOption extends BTDecisionOptionScore {
  index: number;
  option: string;
  rank: number;
}

/**
 * Score every option and assign a 1-based rank (highest weighted score first).
 * Unscored options keep `rank: 0` and sort last.
 */
export function btRankOptions(
  criteria: BTDecisionCriterion[],
  options: BTMentalModelOption[],
): BTRankedOption[] {
  const scored = options.map((option, index) => ({
    index,
    option: option.option,
    ...btScoreOption(criteria, option),
  }));

  const ranked = scored
    .filter((item) => item.weighted !== null)
    .sort((a, b) => (b.weighted ?? 0) - (a.weighted ?? 0));

  const rankByIndex = new Map<number, number>();
  ranked.forEach((item, position) => {
    rankByIndex.set(item.index, position + 1);
  });

  return scored.map((item) => ({
    ...item,
    rank: rankByIndex.get(item.index) ?? 0,
  }));
}

/** Convert a 0–10 weighted score to a displayed 0–100 percentage. */
export function btWeightedPercent(weighted: number | null): number | null {
  return weighted === null ? null : Math.round(weighted * 10);
}
