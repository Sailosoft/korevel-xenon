// BTTaskBuilder.Prompt.ts — types + prompt for Task Builder.

export interface BTTaskBuilderInput {
  inquiry: string;
  context: string;
  constraints: string;
  desiredOutcome: string;
  deadline: string;
}

export interface BTTaskStep {
  order: number;
  action: string;
  details: string;
  doneWhen: string;
  owner?: string;
  estimate?: string;
}

export interface BTTaskBuilderOutput {
  title: string;
  summary: string;
  assumptions: string[];
  steps: BTTaskStep[];
  checklist: string[];
  risks: string[];
  openQuestions: string[];
  definitionOfDone: string[];
}

export const BT_TASK_BUILDER_SYSTEM = `You are a practical project planner. Turn an inquiry into an actionable task plan with clear steps, owners/estimates when useful, concrete done criteria, risks, and questions. Cut scope where possible and make the first step immediately doable. Do not pad with generic advice.`;

export const BT_TASK_BUILDER_TEMPLATE = `Build an action plan for this inquiry:

Inquiry: {{inquiry}}
Context: {{context}}
Constraints: {{constraints}}
Desired outcome: {{desiredOutcome}}
Deadline / effort: {{deadline}}

Return a title, summary, assumptions, ordered steps (action, details, doneWhen, optional owner/estimate), a short checklist, risks, open questions, and definition of done.`;
