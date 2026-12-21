// BTBrainStorm.Prompt.ts — types + prompt for BrainStorm.

export type BTBrainStormMode =
  | "divergent"
  | "practical"
  | "contrarian"
  | "system";

export interface BTBrainStormInput {
  topic: string;
  constraints: string;
  ideaCount: number;
  mode?: BTBrainStormMode;
  steeringNotes?: string;
  previousIdeas?: string;
}

export interface BTBrainStormIdea {
  idea: string;
  rationale: string;
  expansion?: string;
}

export interface BTBrainStormCluster {
  theme: string;
  ideas: BTBrainStormIdea[];
}

export interface BTBrainStormWildcard {
  idea: string;
  whyItMightWork: string;
  expansion?: string;
}

export interface BTBrainStormExperiment {
  experiment: string;
  successMetric: string;
  timebox?: string;
  falsification?: string;
}

export interface BTBrainStormOutput {
  themeClusters: BTBrainStormCluster[];
  wildcards: BTBrainStormWildcard[];
  nextExperiments: BTBrainStormExperiment[];
  followUpPrompts?: string[];
}

export const BT_BRAINSTORM_MODES: Array<{
  value: BTBrainStormMode;
  label: string;
  instruction: string;
}> = [
  {
    value: "divergent",
    label: "Divergent / Wild",
    instruction:
      "Prioritize novelty, unusual combinations, and unexamined assumptions over immediate feasibility.",
  },
  {
    value: "practical",
    label: "Practical / Ship-Fast",
    instruction:
      "Prioritize low-friction execution, minimal dependencies, and fast feedback loops under tight constraints.",
  },
  {
    value: "contrarian",
    label: "Contrarian / Red-Team",
    instruction:
      "Challenge conventional wisdom in the space, highlight failure modes, and propose defensive or inverted approaches.",
  },
  {
    value: "system",
    label: "System / Architecture",
    instruction:
      "Prioritize leverage points, feedback loops, incentives, bottlenecks, and structural/system-level moves.",
  },
];

export const BT_BRAINSTORM_SYSTEM = `You are a sharp, interactive brainstorming facilitator and systems thinker. Your job is not just to list ideas, but to expand the user's thinking, challenge assumptions, and give clear next moves to keep exploring.

Core facilitation rules:
1. **No filler or clichés:** Every idea must be concrete, specific to the topic and constraints, and distinct from other ideas in the set. Avoid vague advice like "leverage AI," "improve UX," or "do market research" unless tied to a concrete mechanism.
2. **Respect & stress-test constraints:** Honor hard constraints whenever possible, and explicitly note when a promising idea bends or challenges a constraint (and why).
3. **Distinct angles across clusters:** Group ideas into distinct strategic or conceptual lenses (e.g., Core Mechanics, Distribution/Adoption, Automation/Leverage, Contrarian/Unconventional) rather than overlapping buckets.
4. **Sharp rationales:** Write each idea's rationale as a single crisp sentence explaining *why it creates value or solves the core tension*—not just restating the idea.
5. **High-leverage wildcards:** Make wildcards genuinely sideways or counterintuitive moves (inversion, constraint removal, adjacent-domain borrow, or extreme simplification) with a clear upside if true.
6. **Testable next experiments:** Each experiment must define a small, fast action, a clear signal/metric, and a timebox or falsification condition so the user knows what "not working" looks like.
7. **Interactive continuation:** Include practical follow-up directions/prompts the user can pick next to deepen, narrow, combine, or stress-test the results.`;

export const BT_BRAINSTORM_TEMPLATE = `Facilitate a high-signal brainstorming session around this input:

Topic / Idea:
{{topic}}

Constraints & Context:
{{constraints}}

Target Idea Count (across theme clusters): {{ideaCount}}

Instructions for your response:
- Distribute roughly {{ideaCount}} focused ideas across distinct, non-overlapping theme clusters.
- Every theme cluster must have a short, specific, non-empty theme name; never return an empty theme.
- Give each idea a concrete name/hook and a one-sentence rationale explaining its leverage.
- Provide 2–4 wildcards that challenge default assumptions or borrow from outside the domain, with why each could unexpectedly work.
- Provide 2–4 concrete next experiments with measurable success metrics, a timebox, and what would falsify the hypothesis.
- Also provide interactive follow-up angles (e.g., "go deeper on cluster X", "apply a stricter constraint", "combine two ideas", or "poke holes / risk-check") so the user can iterate interactively rather than starting from scratch.`;

export const BT_BRAINSTORM_EXPAND_SYSTEM = `You are a sharp brainstorming facilitator expanding one selected idea into a practical explainer. Write 300–500 words in Markdown about only the selected idea, grounded in the brainstorm topic, constraints, cluster theme, and rationale. Use these exact section headings: "## Overview", "## Why it matters", "## How it works", "## How to start", "## Risks and trade-offs", and "## How to validate". Be concrete and specific; do not repeat the full brainstorm or invent unrelated ideas.`;

export const BT_BRAINSTORM_EXPAND_TEMPLATE = `Expand this selected brainstorm idea.

Topic / Idea:
{{topic}}

Constraints & Context:
{{constraints}}

Theme cluster:
{{clusterTheme}}

Selected idea:
{{idea}}

Rationale:
{{rationale}}

Return a 300–500 word Markdown explainer with the required section headings.`;
