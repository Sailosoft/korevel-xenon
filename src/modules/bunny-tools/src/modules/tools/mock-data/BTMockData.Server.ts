"use server";

// BTMockData.Server.ts — field suggestion + CSV record generation.

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_MOCK_RECORDS_SYSTEM,
  BT_MOCK_RECORDS_TEMPLATE,
  BT_MOCK_SUGGEST_SYSTEM,
  BT_MOCK_SUGGEST_TEMPLATE,
  type BTMockDataInput,
  type BTMockField,
  type BTMockRecords,
} from "./BTMockData.Prompt";
import { BT_LIMITS } from "../../../btFunctions";

const FIELDS_SCHEMA: HelixAISchemaOptions = {
  name: "bt_mock_fields",
  description: "Suggested columns for a mock dataset.",
  properties: {
    fields: {
      type: "array",
      description: "Suggested fields.",
      items: {
        type: "object",
        description: "One field.",
        properties: {
          name: { type: "string", description: "snake_case column name." },
          type: { type: "string", description: "Data type, e.g. uuid, string, integer, date." },
          description: { type: "string", description: "What the column contains." },
        },
      },
    },
  },
};

const RECORDS_SCHEMA: HelixAISchemaOptions = {
  name: "bt_mock_records",
  description: "Mock records encoded as CSV plus the ordered columns.",
  properties: {
    columns: {
      type: "array",
      description: "Ordered column names used in the CSV.",
      items: { type: "string", description: "A column name." },
    },
    csv: {
      type: "string",
      description: "Raw CSV including a header row and data rows.",
    },
  },
};

export async function btSuggestMockFields(
  input: { tableName: string; description: string },
  context?: BTRunContext,
): Promise<BTMockField[]> {
  if (!input.description.trim()) {
    throw new Error("Describe the dataset so fields can be suggested.");
  }

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_MOCK_SUGGEST_SYSTEM,
      template: BT_MOCK_SUGGEST_TEMPLATE,
      input,
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: FIELDS_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 2000,
    });

    return Array.isArray(result.fields)
      ? (result.fields as Array<Record<string, unknown>>)
          .filter((field) => field && typeof field === "object")
          .map((field, index) => ({
            name:
              typeof field.name === "string" && field.name.trim()
                ? field.name.trim()
                : `column_${index + 1}`,
            type: typeof field.type === "string" ? field.type : "string",
            description:
              typeof field.description === "string" ? field.description : "",
          }))
      : [];
  } catch (error) {
    throw btNormalizeToolError("mock-data-fields", error);
  }
}

export async function btGenerateMockRecords(
  input: BTMockDataInput & { fields: BTMockField[] },
  context?: BTRunContext,
): Promise<BTMockRecords> {
  if (!input.description.trim()) throw new Error("A dataset description is required.");
  const fields = input.fields.filter((field) => field.name.trim().length > 0);
  if (fields.length === 0) throw new Error("Suggest or add at least one field first.");

  const count = Math.max(1, Math.min(BT_LIMITS.mockDataRows, input.recordCount || 10));
  const fieldBlock = fields
    .map((field) => `- ${field.name} (${field.type}): ${field.description}`)
    .join("\n");

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_MOCK_RECORDS_SYSTEM,
      template: BT_MOCK_RECORDS_TEMPLATE,
      input: {
        tableName: input.tableName || "mock_table",
        description: input.description,
        recordCount: count,
      },
      context,
      extraBlock: `## Columns\n\n${fieldBlock}`,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: RECORDS_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 8000,
    });

    const columns = Array.isArray(result.columns)
      ? result.columns.filter((column): column is string => typeof column === "string")
      : fields.map((field) => field.name);

    const rawCsv = typeof result.csv === "string" ? result.csv : "";
    const csv = rawCsv
      .replace(/^```(?:csv)?\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    return {
      tableName: input.tableName?.trim() || "mock_table",
      columns,
      csv,
    };
  } catch (error) {
    throw btNormalizeToolError("mock-data-records", error);
  }
}
