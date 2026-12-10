// BTOcr.Prompt.ts — types + prompt for OCR / structured extraction.

export interface BTOcrInput {
  text: string;
  targetFields: string;
}

export interface BTOcrResult {
  columns: string[];
  rows: string[][];
  notes: string;
}

export const BT_OCR_SYSTEM = `You are a meticulous data extraction engine. Extract structured records from the supplied text or image. Follow the requested target fields when possible; otherwise choose sensible columns from the content. Preserve values exactly as written. Do not invent records. Put uncertainty or unreadable content in the notes field.`;

export const BT_OCR_TEMPLATE = `Extract records from the content below.

Target fields (comma-separated, optional):
{{targetFields}}

Rules:
- Return a columns array in display order.
- Return rows as arrays of strings aligned to the columns.
- If no records are found, return empty arrays and explain why in notes.
- Never fabricate values.`;
