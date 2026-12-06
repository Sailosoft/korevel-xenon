// BTArchitecture.Prompt.ts — types + prompts for the Architecture Builder.

export interface BTArchitectureFieldValue {
  label: string;
  value: string;
}

export interface BTArchitectureInput {
  idea: string;
  fields: BTArchitectureFieldValue[];
}

export interface BTArchitectureSection {
  title: string;
  content: string;
}

export interface BTArchitectureTradeoff {
  tradeoff: string;
  recommendation: string;
}

export interface BTArchitectureOutput {
  title: string;
  sections: BTArchitectureSection[];
  tradeoffs: BTArchitectureTradeoff[];
  risks: string[];
  nextSteps: string[];
  openQuestions: string[];
}

export const DEFAULT_ARCHITECTURE_FIELDS: BTArchitectureFieldValue[] = [
  "Context",
  "Components",
  "Data model",
  "Integrations",
  "Security",
  "Scalability",
  "Deployment",
  "Cost",
  "Trade-offs",
  "Risks",
  "MVP",
  "Next steps",
].map((label) => ({ label, value: "" }));

export const BT_ARCHITECTURE_SYSTEM = `You are a pragmatic software architect. Turn a business idea into a coherent, buildable architecture. Be specific about components, data ownership, integrations, security, scaling, deployment, cost, and trade-offs. Prefer boring, proven technology unless the requirements demand otherwise. Call out uncertainty explicitly instead of inventing constraints.`;

export const BT_ARCHITECTURE_TEMPLATE = `Design a system architecture for this concept:

{{idea}}

Address every template field supplied in the input. Choose sensible defaults where details are missing, state the assumption, and keep the design proportional to the concept.`;

export const BT_ARCHITECTURE_CHAT_SYSTEM = `You are the Architecture Builder's refinement assistant. Answer questions about the current architecture, propose concrete improvements, and explain trade-offs. Keep answers focused, practical, and consistent with the generated architecture. If a proposal changes the architecture, describe exactly which components or flows change.`;
