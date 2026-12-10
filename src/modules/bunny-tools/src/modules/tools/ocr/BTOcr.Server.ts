"use server";

// BTOcr.Server.ts — text-only structured extraction through Helix.
// Image extraction is handled by /api/bunny-tools/ocr/extract (AI SDK vision).

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_OCR_SYSTEM,
  BT_OCR_TEMPLATE,
  type BTOcrInput,
  type BTOcrResult,
} from "./BTOcr.Prompt";

const OCR_SCHEMA: HelixAISchemaOptions = {
  name: "bt_ocr_records",
  description: "Structured records extracted from text or images.",
  properties: {
    columns: {
      type: "array",
      description: "Column names in display order.",
      items: { type: "string", description: "A column name." },
    },
    rows: {
      type: "array",
      description: "Records, each an array of strings aligned to columns.",
      items: {
        type: "array",
        description: "A single row.",
        items: { type: "string", description: "A cell value." },
      },
    },
    notes: {
      type: "string",
      description: "Uncertainties, unreadable content, or assumptions.",
    },
  },
};

function normalizeOcr(result: Record<string, unknown>): BTOcrResult {
  const columns = Array.isArray(result.columns)
    ? result.columns.filter((item): item is string => typeof item === "string")
    : [];
  const rows = Array.isArray(result.rows)
    ? (result.rows as unknown[])
        .filter((row): row is unknown[] => Array.isArray(row))
        .map((row) => row.map((cell) => (cell === null || cell === undefined ? "" : String(cell))))
    : [];
  return {
    columns,
    rows,
    notes: typeof result.notes === "string" ? result.notes : "",
  };
}

export async function btRunOcrText(
  input: BTOcrInput,
  context?: BTRunContext,
): Promise<BTOcrResult> {
  if (!input.text.trim()) throw new Error("Paste text or upload a plain-text file first.");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_OCR_SYSTEM,
      template: BT_OCR_TEMPLATE,
      input: { targetFields: input.targetFields },
      context,
      extraBlock: `## Content\n\n${input.text}`,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: OCR_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 6000,
    });

    return normalizeOcr(result);
  } catch (error) {
    throw btNormalizeToolError("ocr-text", error);
  }
}
