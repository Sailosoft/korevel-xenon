"use server";

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_DOCTOR_DISCLAIMER,
  BT_DOCTOR_SYSTEM,
  BT_DOCTOR_TEMPLATE,
  type BTDoctorFinding,
  type BTDoctorInput,
  type BTDoctorOutput,
  type BTDoctorQuestionAnswer,
} from "./BTDoctor.Prompt";

const DOCTOR_SCHEMA: HelixAISchemaOptions = {
  name: "bt_doctor_consultation",
  description:
    "Organized consultation findings, questions, urgency, search keywords, and disclaimer.",
  properties: {
    summary: { type: "string", description: "Neutral summary of the concerns." },
    findings: {
      type: "array",
      description: "Findings to discuss, never a diagnosis.",
      items: {
        type: "object",
        description: "One finding for the consultation note.",
        properties: {
          title: {
            type: "string",
            description: "Short neutral finding title.",
          },
          detail: {
            type: "string",
            description: "One or two sentences describing the finding.",
          },
          category: {
            type: "string",
            description:
              "Category such as symptom, history, medication, lab, lifestyle, or question.",
          },
          significance: {
            type: "string",
            description: "Why this matters or what to discuss with a clinician.",
          },
          keywords: {
            type: "array",
            description: "1-4 short neutral search keywords.",
            items: { type: "string", description: "A search keyword." },
          },
        },
      },
    },
    considerations: {
      type: "array",
      description: "Possible considerations (not a diagnosis).",
      items: { type: "string", description: "A consideration." },
    },
    possibleConditions: {
      type: "array",
      description:
        "Possible diseases or conditions to discuss with a clinician. Frame every item as a possibility, never a diagnosis.",
      items: { type: "string", description: "A possible condition to discuss." },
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
    searchTerms: {
      type: "array",
      description: "Flat list of neutral search keywords.",
      items: { type: "string", description: "A search term." },
    },
    disclaimer: { type: "string", description: "Medical disclaimer." },
  },
};

function toArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function toText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function toFindings(value: unknown): BTDoctorFinding[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object" && !Array.isArray(item),
    )
    .map((item) => ({
      title: toText(item.title).trim(),
      detail: toText(item.detail).trim(),
      category: toText(item.category).trim() || "finding",
      significance: toText(item.significance).trim(),
      keywords: toArray(item.keywords)
        .map((keyword) => keyword.trim())
        .filter((keyword) => keyword.length > 0)
        .slice(0, 6),
    }))
    .filter((finding) => finding.title.length > 0 || finding.detail.length > 0);
}

function uniqueTerms(values: string[]): string[] {
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const value of values) {
    const term = value.trim();
    const key = term.toLowerCase();
    if (!term || seen.has(key)) continue;
    seen.add(key);
    terms.push(term);
  }
  return terms;
}

export async function btRunDoctor(
  input: BTDoctorInput,
  context?: BTRunContext,
): Promise<BTDoctorOutput> {
  if (!input.concerns.trim() && !input.symptoms.trim()) {
    throw new Error("Describe at least one concern or symptom.");
  }

  try {
    const extraBlocks = [
      input.patientContext?.trim()
        ? `## Patient context (de-identified)\n\n${input.patientContext.trim()}`
        : "",
      input.records.trim() ? `## Selected medical records\n\n${input.records}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const { system, user } = btBuildPrompt({
      baseSystem: BT_DOCTOR_SYSTEM,
      template: BT_DOCTOR_TEMPLATE,
      input: {
        concerns: input.concerns,
        symptoms: input.symptoms,
        history: input.history,
      },
      context,
      extraBlock: extraBlocks || undefined,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: DOCTOR_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 4500,
    });

    const findings = toFindings(result.findings);
    const explicitTerms = toArray(result.searchTerms);
    const searchTerms = uniqueTerms([
      ...explicitTerms,
      ...findings.flatMap((finding) => finding.keywords),
    ]).slice(0, 24);
    const considerations = toArray(result.considerations);
    const fallbackConsiderations = findings
      .map((finding) => finding.title)
      .filter((title) => title.length > 0);

    return {
      summary: toText(result.summary),
      findings,
      considerations:
        considerations.length > 0 ? considerations : fallbackConsiderations,
      possibleConditions: toArray(result.possibleConditions)
        .map((item) => item.trim())
        .filter((item) => item.length > 0),
      questionsToAsk: toArray(result.questionsToAsk),
      specialistType: toText(result.specialistType),
      urgency: toText(result.urgency),
      redFlags: toArray(result.redFlags),
      searchTerms,
      disclaimer:
        toText(result.disclaimer).trim() || BT_DOCTOR_DISCLAIMER,
    };
  } catch (error) {
    throw btNormalizeToolError("doctor", error);
  }
}

const QUESTION_ANSWER_SCHEMA: HelixAISchemaOptions = {
  name: "bt_doctor_question_answer",
  description:
    "A patient-friendly, non-diagnostic answer to one consultation question with caveats and disclaimer.",
  properties: {
    answer: {
      type: "string",
      description:
        "Plain-language answer based only on the consultation context, without diagnosing or prescribing.",
    },
    caveats: {
      type: "array",
      description: "Important limitations or things to confirm with a clinician.",
      items: { type: "string", description: "A caveat." },
    },
    disclaimer: { type: "string", description: "Medical disclaimer." },
  },
};

export async function btAnswerDoctorQuestion(params: {
  question: string;
  consultationContext: string;
  context?: BTRunContext;
}): Promise<BTDoctorQuestionAnswer> {
  const question = params.question.trim();
  if (!question) throw new Error("A question is required.");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: `${BT_DOCTOR_SYSTEM}

You are answering a single question about an existing consultation note. Do not diagnose, prescribe, or give medication doses. State uncertainty and encourage discussing the question with a qualified clinician.`,
      template: `Answer this question:
{{question}}`,
      input: { question },
      context: params.context,
      extraBlock: `## Consultation context\n\n${params.consultationContext.slice(0, 12_000)}`,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: QUESTION_ANSWER_SCHEMA,
      aiConfig: params.context?.aiConfig,
      temperature: params.context?.aiConfig?.temperature,
      maxToken: 1500,
    });

    return {
      answer: toText(result.answer),
      caveats: toArray(result.caveats),
      disclaimer: toText(result.disclaimer).trim() || BT_DOCTOR_DISCLAIMER,
    };
  } catch (error) {
    throw btNormalizeToolError("doctor-question", error);
  }
}
