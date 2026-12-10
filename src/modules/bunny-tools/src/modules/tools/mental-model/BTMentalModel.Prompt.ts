// BTMentalModel.Prompt.ts — types + prompt for Mental Model.

export interface BTMentalModelInput {
  decision: string;
  context: string;
  options: string;
  constraints: string;
}

export interface BTMentalModelAssumption {
  assumption: string;
  test: string;
}

export interface BTMentalModelBias {
  bias: string;
  mitigation: string;
}

export interface BTMentalModelOption {
  option: string;
  pros: string[];
  cons: string[];
  score: string;
}

export interface BTMentalModelOutput {
  firstPrinciples: string[];
  assumptions: BTMentalModelAssumption[];
  secondOrderConsequences: string[];
  biases: BTMentalModelBias[];
  options: BTMentalModelOption[];
  recommendation: string;
  journalPrompts: string[];
}

export const BT_MENTAL_MODEL_SYSTEM = `You are a rigorous decision analyst. Break the decision down from first principles, surface hidden assumptions and second-order consequences, identify cognitive biases, and compare options honestly. Do not pretend certainty. A recommendation must state its conditions and what would change it.`;

export const BT_MENTAL_MODEL_TEMPLATE = `Analyze this decision.

Decision: {{decision}}
Context: {{context}}
Options considered: {{options}}
Constraints: {{constraints}}

Return first-principles reasoning, assumptions with tests, second-order consequences, biases with mitigations, option pros/cons with a rough score, a recommendation, and journal prompts.`;
