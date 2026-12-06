"use server";

// BTEmail.Server.ts — structured email rewriting through Helix.

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import {
  BT_EMAIL_SYSTEM,
  BT_EMAIL_TEMPLATE,
  type BTEmailInput,
  type BTEmailOutput,
} from "./BTEmail.Prompt";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";

const EMAIL_SCHEMA: HelixAISchemaOptions = {
  name: "bt_email_rewrite",
  description: "A rewritten email with subject, body, change summary, and alternatives.",
  properties: {
    subject: { type: "string", description: "The revised subject line." },
    body: { type: "string", description: "The full rewritten email body." },
    changeSummary: {
      type: "string",
      description: "A short summary of what changed and why.",
    },
    alternatives: {
      type: "array",
      description: "Two alternative versions with distinct angles.",
      items: {
        type: "object",
        description: "An alternative email version.",
        properties: {
          label: { type: "string", description: "Short label for this alternative." },
          body: { type: "string", description: "The alternative email body." },
        },
      },
    },
    notes: {
      type: "string",
      description: "Optional caveats or assumptions (empty string when none).",
    },
  },
};

function normalizeEmail(result: Record<string, unknown>): BTEmailOutput {
  return {
    subject: typeof result.subject === "string" ? result.subject : "",
    body: typeof result.body === "string" ? result.body : "",
    changeSummary:
      typeof result.changeSummary === "string" ? result.changeSummary : "",
    alternatives: Array.isArray(result.alternatives)
      ? (result.alternatives as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            label: typeof item.label === "string" ? item.label : "Alternative",
            body: typeof item.body === "string" ? item.body : "",
          }))
      : [],
    notes: typeof result.notes === "string" ? result.notes : undefined,
  };
}

export async function btRunEmail(
  input: BTEmailInput,
  context?: BTRunContext,
): Promise<BTEmailOutput> {
  if (!input.draft.trim()) throw new Error("Email draft is required.");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_EMAIL_SYSTEM,
      template: BT_EMAIL_TEMPLATE,
      input: input as unknown as Record<string, unknown>,
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: EMAIL_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 3000,
    });

    return normalizeEmail(result);
  } catch (error) {
    throw btNormalizeToolError("email", error);
  }
}
