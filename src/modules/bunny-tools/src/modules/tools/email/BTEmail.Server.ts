"use server";

// BTEmail.Server.ts — email rewriting through Helix, branching on the selected
// output mode:
//   standard   → plain text (no schema)
//   structured → JSON { subject, body, explanation }
//   tones      → JSON { explanation, options: [{ tone, subject, body }] }
//
// When `input.refinement` is present and a previous result is supplied, the
// prompt asks the model to revise that result instead of starting over.

import {
  btGenerateStructured,
  btGenerateText,
} from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import {
  BT_EMAIL_SYSTEM,
  BT_EMAIL_TEMPLATE,
  btEmailModeInstruction,
  type BTEmailInput,
  type BTEmailResult,
  type BTEmailStructuredOutput,
  type BTEmailToneOption,
  type BTEmailTonesOutput,
} from "./BTEmail.Prompt";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import { btJoinPrompt } from "../../../btFunctions.prompt";

const STRUCTURED_SCHEMA: HelixAISchemaOptions = {
  name: "bt_email_structured",
  description: "A final rewritten email with a subject, body, and explanation.",
  properties: {
    subject: { type: "string", description: "The revised subject line." },
    body: { type: "string", description: "The full rewritten email body." },
    explanation: {
      type: "string",
      description: "A short explanation of what changed and why.",
    },
  },
};

const TONES_SCHEMA: HelixAISchemaOptions = {
  name: "bt_email_tones",
  description: "Three tone variants of the rewritten email.",
  properties: {
    explanation: {
      type: "string",
      description: "A short explanation of the tone choices.",
    },
    options: {
      type: "array",
      description: "Exactly three tone variants.",
      items: {
        type: "object",
        description: "A single tone variant.",
        properties: {
          tone: { type: "string", description: "Short tone label." },
          subject: { type: "string", description: "Subject line for this tone." },
          body: { type: "string", description: "Email body for this tone." },
        },
      },
    },
  },
};

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function normalizeStructured(
  result: Record<string, unknown>,
): BTEmailStructuredOutput {
  return {
    mode: "structured",
    subject: asString(result.subject),
    body: asString(result.body),
    explanation: asString(result.explanation),
  };
}

function normalizeTones(result: Record<string, unknown>): BTEmailTonesOutput {
  const options: BTEmailToneOption[] = Array.isArray(result.options)
    ? (result.options as Array<Record<string, unknown>>)
        .filter((item) => item && typeof item === "object")
        .map((item) => ({
          tone: asString(item.tone) || "Variant",
          subject: asString(item.subject),
          body: asString(item.body),
        }))
        .slice(0, 3)
    : [];

  return {
    mode: "tones",
    explanation: asString(result.explanation),
    options,
  };
}

export async function btRunEmail(
  input: BTEmailInput,
  context?: BTRunContext,
  previous?: BTEmailResult,
): Promise<BTEmailResult> {
  if (!input.draft.trim()) throw new Error("Email draft is required.");

  try {
    const refinementBlock =
      input.refinement?.trim() && previous
        ? `## Refinement\nRevise the previous result per these instructions instead of starting over:\n${input.refinement.trim()}\n\n### Previous result (JSON)\n${JSON.stringify(
            previous,
            null,
            2,
          )}`
        : undefined;

    const extraBlock = btJoinPrompt(
      btEmailModeInstruction(input.outputMode),
      refinementBlock,
    );

    const { system, user } = btBuildPrompt({
      baseSystem: BT_EMAIL_SYSTEM,
      template: BT_EMAIL_TEMPLATE,
      input: input as unknown as Record<string, unknown>,
      context,
      extraBlock,
    });

    if (input.outputMode === "standard") {
      const text = await btGenerateText({
        system,
        user,
        aiConfig: context?.aiConfig,
        temperature: context?.aiConfig?.temperature,
        maxToken: 2500,
      });
      return { mode: "standard", text };
    }

    if (input.outputMode === "tones") {
      const result = await btGenerateStructured({
        system,
        user,
        schema: TONES_SCHEMA,
        aiConfig: context?.aiConfig,
        temperature: context?.aiConfig?.temperature,
        maxToken: 3000,
      });
      return normalizeTones(result);
    }

    const result = await btGenerateStructured({
      system,
      user,
      schema: STRUCTURED_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 2500,
    });
    return normalizeStructured(result);
  } catch (error) {
    throw btNormalizeToolError("email", error);
  }
}
