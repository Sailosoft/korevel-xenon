// BTMentalModel.Prompt.ts — types + prompts for the Mental Model decision workspace.

export type BTDecisionType = "one-way" | "two-way";

export type BTDecisionStakes = "low" | "medium" | "high" | "";

export type BTDecisionReversibility = "easy" | "costly" | "irreversible" | "";

export interface BTDecisionCriterion {
  id: string;
  label: string;
  weight: number;
}

export interface BTMentalModelInput {
  decision: string;
  decisionType: BTDecisionType;
  stakes: BTDecisionStakes;
  reversibility: BTDecisionReversibility;
  timeHorizon: string;
  decisionBy: string;
  confidence: number;
  values: string;
  stakeholders: string;
  context: string;
  options: string;
  constraints: string;
  criteria: BTDecisionCriterion[];
  killCriteria: string;
}

export interface BTMentalModelAssumption {
  assumption: string;
  test: string;
}

export interface BTMentalModelBias {
  bias: string;
  mitigation: string;
}

export interface BTMentalModelCriterionScore {
  criterion: string;
  score: number;
  rationale?: string;
}

export interface BTMentalModelOption {
  option: string;
  description?: string;
  criterionScores?: BTMentalModelCriterionScore[];
  pros: string[];
  cons: string[];
  /** Legacy free-text score from earlier runs. */
  score?: string;
}

export interface BTMentalModelBaseRate {
  referenceClass: string;
  baseRate: string;
  implication: string;
}

export interface BTMentalModelOutput {
  firstPrinciples: string[];
  assumptions: BTMentalModelAssumption[];
  baseRates?: BTMentalModelBaseRate[];
  secondOrderConsequences: string[];
  preMortem?: string[];
  inversion?: string[];
  biases: BTMentalModelBias[];
  options: BTMentalModelOption[];
  recommendation: string;
  recommendedOption?: string;
  conditions?: string[];
  whatWouldChangeIt?: string[];
  killCriteria?: string[];
  confidence?: number;
  suggestedReviewDate?: string;
  journalPrompts: string[];
}

const DEFAULT_CRITERIA: BTDecisionCriterion[] = [
  { id: "impact", label: "Impact / upside", weight: 3 },
  { id: "feasibility", label: "Feasibility / effort", weight: 3 },
  { id: "cost", label: "Cost / resources", weight: 3 },
  { id: "risk", label: "Risk / downside", weight: 3 },
  { id: "reversibility", label: "Reversibility", weight: 3 },
  { id: "values", label: "Values / goal fit", weight: 3 },
];

/** Fresh, mutable copies of the default criteria. */
export function btDefaultDecisionCriteria(): BTDecisionCriterion[] {
  return DEFAULT_CRITERIA.map((criterion) => ({ ...criterion }));
}

export const BT_MENTAL_MODEL_SYSTEM = `You are a rigorous decision analyst. Break the decision down from first principles, surface hidden assumptions and second-order consequences, identify cognitive biases, and compare options honestly.

Ground the analysis in the outside view: name the reference class and a realistic base rate before arguing from the specifics. Run a pre-mortem (assume the decision failed and explain why) and an inversion (what guarantees failure?). Respect the decision frame: a one-way-door decision deserves more caution than a two-way-door decision.

Score every option from 0 to 10 against each supplied criterion, with a one-line rationale per score. Do not pretend certainty. A recommendation must state its conditions, the user's stated confidence, and what would change it.`;

export const BT_MENTAL_MODEL_TEMPLATE = `Analyze this decision.

Decision: {{decision}}

Use the decision frame, values, stakeholders, criteria and weights, options, and kill criteria supplied in the input. Score every option against every criterion from 0 to 10 with a short rationale. Return first-principles reasoning, assumptions with cheap tests, base rates, second-order consequences, a pre-mortem, an inversion, biases with mitigations, option pros/cons, a recommendation with conditions, and journal prompts.`;

export const BT_MENTAL_MODEL_CHAT_SYSTEM = `You are the Mental Model workspace's red-team assistant. The user has a decision analysis. Your job is to pressure-test it, not to agree with it.

- Argue against the current recommendation and name the strongest counter-case.
- Surface blind spots, unstated assumptions, and missing stakeholders.
- Point out where the base rate or second-order effects were underweighted.
- Be concrete about what evidence or event would change the recommendation.
- Stay consistent with the analysis; when you propose a change, say exactly which option, score, or assumption changes.`;
