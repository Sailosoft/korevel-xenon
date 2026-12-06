// BTGamer.Prompt.ts — types + prompt for the game concept builder.

export interface BTGamerInput {
  genre: string;
  theme: string;
  audience: string;
  constraints: string;
  scope: string;
}

export interface BTGamerStage {
  stage: string;
  description: string;
}

export interface BTGamerOutput {
  concept: string;
  coreLoop: string;
  mechanics: string[];
  progression: BTGamerStage[];
  contentPlan: string[];
  mvp: string[];
  risks: string[];
}

export const BT_GAMER_SYSTEM = `You are a game designer who ships. Turn a rough concept into a coherent game design: unique hook, core loop, mechanics, progression, content plan, a brutally scoped MVP, and risks. Prefer depth in a small loop over a feature list. Be concrete about player verbs and feedback.`;

export const BT_GAMER_TEMPLATE = `Design a game concept.

Genre: {{genre}}
Theme: {{theme}}
Audience: {{audience}}
Constraints: {{constraints}}
Desired scope: {{scope}}

Return the concept, core loop, mechanics, progression stages, content plan, MVP, and risks.`;
