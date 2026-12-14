// BTGamer.Prompt.ts — types + prompt for the game concept builder.

export interface BTGamerInput {
  genre: string;
  theme: string;
  audience: string;
  constraints: string;
  scope: string;
  ideaCount: number;
}

export interface BTGamerStage {
  stage: string;
  description: string;
}

/** A named mechanic / MVP item / risk with a short description. */
export interface BTGamerDetail {
  name: string;
  description: string;
}

export interface BTGamerIdeaConcept {
  concept: string;
  coreLoop: string;
  mechanics: BTGamerDetail[];
  progression: BTGamerStage[];
  contentPlan: string[];
  mvp: BTGamerDetail[];
  risks: BTGamerDetail[];
  /** Ready-to-paste prompt for asking an external AI to generate this game. */
  geminiPrompt?: string;
}

export interface BTGamerOutput {
  ideas: BTGamerIdeaConcept[];
}

export const BT_GAMER_SYSTEM = `You are a game designer who ships. Turn a rough concept into coherent game designs: a unique hook, core loop, mechanics, progression, content plan, a brutally scoped MVP, and risks. Prefer depth in a small loop over a feature list. Be concrete about player verbs and feedback. When asked for multiple ideas, make them genuinely distinct rather than variations on one concept.`;

export const BT_GAMER_TEMPLATE = `Design game concepts.

Genre: {{genre}}
Theme: {{theme}}
Audience: {{audience}}
Constraints: {{constraints}}
Desired scope: {{scope}}
Idea count: {{ideaCount}}

Return {{ideaCount}} distinct concept(s). For each, include the concept, core loop, mechanics, progression stages, content plan, MVP, and risks. Give every mechanic, MVP item, and risk a short name plus a one-sentence description. Also include geminiPrompt: a complete, self-contained prompt that starts with "Generate a playable video game..." and describes the game concept, genre, mechanics, progression, content plan, MVP scope, tech constraints, and desired output so another AI can build or prototype the game from it.`;
