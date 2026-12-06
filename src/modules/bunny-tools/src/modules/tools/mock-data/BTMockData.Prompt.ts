// BTMockData.Prompt.ts — types + prompts for the Mock Data generator.

export interface BTMockField {
  name: string;
  type: string;
  description: string;
}

export interface BTMockDataInput {
  tableName: string;
  description: string;
  recordCount: number;
  outputFormat: "csv" | "sql";
}

export interface BTMockRecords {
  tableName: string;
  columns: string[];
  csv: string;
}

export const BT_MOCK_SUGGEST_SYSTEM = `You design realistic database tables for mock data. Propose concrete, well-named columns with useful types and short descriptions. Prefer snake_case column names. Include primary-key and foreign-key-like columns only when they make the data more realistic.`;

export const BT_MOCK_SUGGEST_TEMPLATE = `Suggest table fields for this mock dataset.

Table name: {{tableName}}
Description: {{description}}

Return a focused set of fields (typically 5–12). Each field needs a name, a type (e.g. uuid, string, integer, decimal, boolean, date, email, enum), and a one-line description.`;

export const BT_MOCK_RECORDS_SYSTEM = `You generate realistic mock data. Follow the supplied columns exactly, preserve their order, and return a CSV document with a header row followed by data rows. Quote cells that contain commas or quotes. Do not add commentary, markdown fences, or extra columns. Values must look plausible and internally consistent.`;

export const BT_MOCK_RECORDS_TEMPLATE = `Generate mock rows for the table described below.

Table name: {{tableName}}
Description: {{description}}
Requested rows: {{recordCount}}

Use exactly the supplied columns in this order. Return raw CSV only.`;
