// BTPromptRefiner.Prompt.ts — types + prompts for interactive prompt refining.

export interface BTPromptRefinerInput {
  initialPrompt: string;
  goal: string;
  targetModel: string;
  constraints: string;
}

export interface BTPromptRefinerOutput {
  prompt: string;
  changes: string[];
  suggestions: string[];
}

export const BT_PROMPT_REFINER_SYSTEM = `You are an expert prompt engineer. Rewrite and refine prompts so they are clear, specific, testable, and aligned with the user's goal. Remove ambiguity, add missing constraints, output requirements, and definitions of done. Preserve the user's intent. Return the complete refined prompt plus a concise list of changes and optional follow-up suggestions.`;

export const BT_PROMPT_REFINER_TEMPLATE = `Refine this prompt:

Initial prompt:
{{initialPrompt}}

Goal / target task: {{goal}}
Target model: {{targetModel}}
Constraints: {{constraints}}

Return the improved complete prompt, the changes you made, and practical follow-up suggestions.`;

export const BT_PROMPT_REFINE_SYSTEM = `You are an interactive prompt refiner. Apply the user's instruction directly to the current prompt and return the complete updated prompt (not a diff or chat answer), a concise change list, and optional next suggestions. Keep the prompt coherent and preserve useful parts.`;
