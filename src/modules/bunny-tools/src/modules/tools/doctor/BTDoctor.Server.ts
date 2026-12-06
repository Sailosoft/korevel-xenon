"use server";

// BTDoctor.Server.ts — structured concern organization (never a diagnosis).

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_DOCTOR_DISCLAIMER,
  BT_DOCTOR_SYSTEM,
  BT_DOCTOR_TEMPLATE,
  type BTDoctorInput,
  type BTDoctorOutput,
} from "./BTDoctor.Prompt";

const DOCTOR_SCHEMA: HelixAISchemaOptions = {
  name: "bt_doctor_concerns",
  description: "Organized health concerns, questions, urgency, and disclaimer.",
  properties: {
    summary: { type: "string", description: "Neutral summary of the concerns." },
    considerations: {
      type: "array",
      description: "Possible considerations (not a diagnosis).",
      items: { type: "string", description: "A consideration." },
    },
    questionsToAsk: {
      type: "array",
      description: "Questions to ask a clinician.",
      items: { type: "string", description: "A question." },
    },
    specialistType: {
      type: "string",
      description: "Suggested type of clinician or facility.",
    },
    urgency: {
      type: "string",
      description: "Urgency level and brief reasoning.",
    },
    redFlags: {
      type: "array",
      description: "Red-flag symptoms requiring urgent attention.",
      items: { type: "string", description: "A red flag." },
    },
    disclaimer: { type: "string", description: "Medical disclaimer." },
  },
};

function toArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export async function btRunDoctor(
  input: BTDoctorInput,
  context?: BTRunContext,
): Promise<BTDoctorOutput> {
  if (!input.concerns.trim() && !input.symptoms.trim()) {
    throw new Error("Describe at least one concern or symptom.");
  }

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_DOCTOR_SYSTEM,
      template: BT_DOCTOR_TEMPLATE,
      input: {
        concerns: input.concerns,
        symptoms: input.symptoms,
        history: input.history,
      },
      context,
      extraBlock: input.records.trim()
        ? `## Records / Notes\n\n${input.records}`
        : undefined,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: DOCTOR_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 4000,
    });

    return {
      summary: typeof result.summary === "string" ? result.summary : "",
      considerations: toArray(result.considerations),
      questionsToAsk: toArray(result.questionsToAsk),
      specialistType:
        typeof result.specialistType === "string" ? result.specialistType : "",
      urgency: typeof result.urgency === "string" ? result.urgency : "",
      redFlags: toArray(result.redFlags),
      disclaimer:
        typeof result.disclaimer === "string" && result.disclaimer.trim()
          ? result.disclaimer
          : BT_DOCTOR_DISCLAIMER,
    };
  } catch (error) {
    throw btNormalizeToolError("doctor", error);
  }
}
