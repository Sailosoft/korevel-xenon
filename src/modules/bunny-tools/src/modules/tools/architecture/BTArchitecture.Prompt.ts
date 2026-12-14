// BTArchitecture.Prompt.ts — types + prompts for the Architecture Builder.

import type { BTLengthSetting } from "../../../types/BTTypes";

export interface BTArchitectureFieldValue {
  label: string;
  value: string;
  guidance?: string;
  length?: BTLengthSetting;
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

const DEFAULT_GUIDANCE: Record<string, string> = {
  Context: "Users, problem, and constraints.",
  Components: "Major services and their responsibilities.",
  "Data model": "Core entities, ownership, and storage.",
  Integrations: "External systems, protocols, and boundaries.",
  Security: "Authentication, authorization, and data protection.",
  Scalability: "Expected load and the scaling strategy.",
  Deployment: "Environments, CI/CD, and hosting.",
  Cost: "Main cost drivers and a rough budget.",
  "Trade-offs": "Key decisions and the alternatives considered.",
  Risks: "Technical and product risks to watch.",
  MVP: "The smallest valuable slice to ship first.",
  "Next steps": "Concrete follow-up actions.",
};

export const DEFAULT_ARCHITECTURE_FIELDS: BTArchitectureFieldValue[] = Object.keys(
  DEFAULT_GUIDANCE,
).map((label) => ({
  label,
  value: "",
  guidance: DEFAULT_GUIDANCE[label],
  length: { preset: "medium" },
}));

/** Human-readable target-length label used in the prompt and the UI. */
export function btLengthWordsLabel(length?: BTLengthSetting): string {
  switch (length?.preset) {
    case "small":
      return "small (~80–150 words)";
    case "long":
      return "long (~400–700 words)";
    case "custom":
      return `custom (${length.words ?? 300} words)`;
    case "medium":
      return "medium (~200–350 words)";
    default:
      return "unspecified (use your judgment)";
  }
}

export const BT_ARCHITECTURE_SYSTEM = `You are a pragmatic software architect. Turn a business idea into a coherent, buildable architecture. Be specific about components, data ownership, integrations, security, scaling, deployment, cost, and trade-offs. Prefer boring, proven technology unless the requirements demand otherwise. Call out uncertainty explicitly instead of inventing constraints.`;

export const BT_ARCHITECTURE_TEMPLATE = `Design a system architecture for this concept:

{{idea}}

Address every template field supplied in the input. Choose sensible defaults where details are missing, state the assumption, and keep the design proportional to the concept.`;

export const BT_ARCHITECTURE_CHAT_SYSTEM = `You are the Architecture Builder's refinement assistant. Answer questions about the current architecture, propose concrete improvements, and explain trade-offs. Keep answers focused, practical, and consistent with the generated architecture. If a proposal changes the architecture, describe exactly which components or flows change.`;

export const BT_ARCHITECTURE_REFINE_SYSTEM = `You are the Architecture Builder's refinement assistant. Apply the user's requested change directly to the current architecture and return the complete updated architecture in the same structure (title, sections, tradeoffs, risks, nextSteps, openQuestions), plus a concise changeSummary list. Preserve unaffected sections faithfully; only change what the instruction implies. If the instruction is ambiguous, make the most reasonable assumption and note it in changeSummary. Keep the architecture coherent, pragmatic, and proportional to the concept.`;

