// BTEmail.Prompt.ts — client-safe types + prompt text for the Email rewriter.
// No server imports: the component imports the template to compute required
// variables before running.

export type BTEmailOutputMode = "standard" | "structured" | "tones";

export interface BTEmailInput {
  draft: string;
  audience: string;
  tone: string;
  length: string;
  mustInclude: string;
  contextType: string;
  context: string;
  outputMode: BTEmailOutputMode;
  plainText: boolean;
  refinement?: string;
}

export interface BTEmailStandardOutput {
  mode: "standard";
  text: string;
}

export interface BTEmailStructuredOutput {
  mode: "structured";
  subject: string;
  body: string;
  explanation: string;
}

export interface BTEmailToneOption {
  tone: string;
  subject: string;
  body: string;
}

export interface BTEmailTonesOutput {
  mode: "tones";
  explanation: string;
  options: BTEmailToneOption[];
}

export type BTEmailResult =
  | BTEmailStandardOutput
  | BTEmailStructuredOutput
  | BTEmailTonesOutput;

export const BT_EMAIL_CONTEXT_TYPES = [
  { value: "none", label: "No specific context" },
  { value: "conversation", label: "Part of a conversation" },
  { value: "emailed-to-me", label: "Emailed to me (reply)" },
  { value: "idea", label: "A rough idea to turn into an email" },
  { value: "other", label: "Other" },
] as const;

export const BT_EMAIL_SYSTEM = `You are an expert email editor. Rewrite the supplied draft so it is clear, polished, and appropriate for the target audience and tone. Use the supplied context to understand the intent behind the email. Preserve every required point and never invent facts that are not in the draft. Preserve paragraph and line breaks, and keep the email scannable with short paragraphs.`;

export const BT_EMAIL_TEMPLATE = `Rewrite the following email.

Original draft:
{{draft}}

Audience: {{audience}}
Tone: {{tone}}
Desired length: {{length}}
Must include: {{mustInclude}}
Context type: {{contextType}}
Context detail: {{context}}

Requirements:
- Keep the meaning and facts of the original.
- Use the context to interpret and improve the draft.
- Make the subject line specific and compelling.
- Match the requested tone and length.
- Preserve paragraph breaks and line breaks so the email stays readable.`;

/** Per-mode instruction appended to the user prompt. */
export function btEmailModeInstruction(mode: BTEmailOutputMode): string {
  switch (mode) {
    case "standard":
      return "Return the final rewritten email as plain text only. Put the subject on the first line prefixed with `Subject:` followed by the body. Do not add commentary.";
    case "structured":
      return "Return a JSON object with `subject`, `body`, and `explanation`. `body` is the final email body. `explanation` is a short note on what changed and why.";
    case "tones":
      return "Return a JSON object with `explanation` and exactly three `options`, each with a distinct `tone`, `subject`, and `body`.";
    default:
      return "";
  }
}
