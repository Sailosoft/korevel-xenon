// BTBrainStorm.Prompt.ts — types + prompt for BrainStorm.

export interface BTBrainStormInput {
  topic: string;
  constraints: string;
  ideaCount: number;
}

export interface BTBrainStormIdea {
  idea: string;
  rationale: string;
}

export interface BTBrainStormCluster {
  theme: string;
  ideas: BTBrainStormIdea[];
}

export interface BTBrainStormWildcard {
  idea: string;
  whyItMightWork: string;
}

export interface BTBrainStormExperiment {
  experiment: string;
  successMetric: string;
}

export interface BTBrainStormOutput {
  themeClusters: BTBrainStormCluster[];
  wildcards: BTBrainStormWildcard[];
  nextExperiments: BTBrainStormExperiment[];
}

export const BT_BRAINSTORM_SYSTEM = `You are a sharp brainstorming facilitator. Generate distinct, non-obvious ideas grouped by theme. Each idea needs a one-sentence rationale. Include a few wildcards that could be surprisingly effective and concrete next experiments with measurable success criteria. Avoid generic filler.`;

export const BT_BRAINSTORM_TEMPLATE = `Brainstorm around this topic:

{{topic}}

Constraints: {{constraints}}
Target idea count: {{ideaCount}}

Return theme clusters with ideas and rationales, wildcards with why they might work, and next experiments with success metrics.`;
