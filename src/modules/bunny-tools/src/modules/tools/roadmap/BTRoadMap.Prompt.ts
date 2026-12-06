// BTRoadMap.Prompt.ts — types + prompt for RoadMap.

export interface BTRoadMapInput {
  idea: string;
  currentLevel: string;
  timeBudget: string;
  targetGoal: string;
}

export interface BTRoadMapPhase {
  name: string;
  duration: string;
  goals: string[];
  milestones: string[];
  actionItems: string[];
  practiceProjects: string[];
}

export interface BTRoadMapOutput {
  summary: string;
  skills: string[];
  phases: BTRoadMapPhase[];
  habits: string[];
  resources: string[];
}

export const BT_ROADMAP_SYSTEM = `You are a practical learning and career planner. Build a phased roadmap that fits the learner's current level and time budget. Each phase must have measurable milestones, specific action items, and practice projects. Prefer depth over a checklist of buzzwords. Be honest about realistic durations.`;

export const BT_ROADMAP_TEMPLATE = `Build a roadmap.

Idea / field: {{idea}}
Current level: {{currentLevel}}
Time budget: {{timeBudget}}
Target goal: {{targetGoal}}

Return a short summary, the skills to build, and phased milestones with action items and practice projects.`;
