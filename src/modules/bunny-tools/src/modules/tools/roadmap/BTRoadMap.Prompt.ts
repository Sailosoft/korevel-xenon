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

export interface BTRoadMapHabitExplanation {
  habit: string;
  content: string;
  generatedAt: string;
}

export interface BTRoadMapOutput {
  summary: string;
  skills: string[];
  phases: BTRoadMapPhase[];
  habits: string[];
  resources: string[];
  habitExplanations?: BTRoadMapHabitExplanation[];
}

export function btNormalizeRoadmapHabitExplanations(
  value: unknown,
): BTRoadMapHabitExplanation[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object",
    )
    .map((item) => ({
      habit: typeof item.habit === "string" ? item.habit.trim() : "",
      content: typeof item.content === "string" ? item.content : "",
      generatedAt:
        typeof item.generatedAt === "string" ? item.generatedAt : "",
    }))
    .filter((item) => item.habit.length > 0 && item.content.trim().length > 0);
}

export function btUpsertRoadmapHabitExplanation(
  existing: unknown,
  habit: string,
  content: string,
): BTRoadMapHabitExplanation[] {
  const next: BTRoadMapHabitExplanation = {
    habit: habit.trim(),
    content,
    generatedAt: new Date().toISOString(),
  };
  const current = btNormalizeRoadmapHabitExplanations(existing);
  const index = current.findIndex((item) => item.habit === next.habit);
  if (index === -1) return [...current, next];
  return current.map((item, itemIndex) => (itemIndex === index ? next : item));
}

export const BT_ROADMAP_SYSTEM = `You are a practical learning and career planner. Build a phased roadmap that fits the learner's current level and time budget. Each phase must have measurable milestones, specific action items, and practice projects. Prefer depth over a checklist of buzzwords. Be honest about realistic durations.`;

export const BT_ROADMAP_TEMPLATE = `Build a roadmap.

Idea / field: {{idea}}
Current level: {{currentLevel}}
Time budget: {{timeBudget}}
Target goal: {{targetGoal}}

Return a short summary, the skills to build, and phased milestones with action items and practice projects.`;
