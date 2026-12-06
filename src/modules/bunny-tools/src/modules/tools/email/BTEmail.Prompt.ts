// BTEmail.Prompt.ts — client-safe types + prompt text for the Email rewriter.
// No server imports: the component imports the template to compute required
// variables before running.

export interface BTEmailInput {
  draft: string;
  audience: string;
  tone: string;
  length: string;
  mustInclude: string;
}

export interface BTEmailAlternative {
  label: string;
  body: string;
}

export interface BTEmailOutput {
  subject: string;
  body: string;
  changeSummary: string;
  alternatives: BTEmailAlternative[];
  notes?: string;
}

export const BT_EMAIL_SYSTEM = `You are an expert email editor. Rewrite the supplied draft so it is clear, polished, and appropriate for the target audience and tone. Preserve every required point. Never invent facts that are not in the draft. Return a strong subject line, the rewritten body, a concise change summary, and two alternative versions with different angles.`;

export const BT_EMAIL_TEMPLATE = `Rewrite the following email.

Original draft:
{{draft}}

Audience: {{audience}}
Tone: {{tone}}
Desired length: {{length}}
Must include: {{mustInclude}}

Requirements:
- Keep the meaning and facts of the original.
- Make the subject line specific and compelling.
- Provide the rewritten body.
- Summarize what changed and why.
- Provide two alternative versions (different tone or structure) with short labels.`;
