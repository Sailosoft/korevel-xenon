// btFunctions.export.ts — pure export helpers (CSV, PostgreSQL, Markdown, JSON)
// plus browser download/clipboard wrappers.
//
// The conversion helpers are pure and client/server safe. The download helpers
// guard `window`/`navigator` so importing this file never crashes SSR.

import type { BTSavedContentType } from "./types/BTTypes";
import { btSlugify } from "./btFunctions";

export type BTCellValue = string | number | boolean | null | undefined;
export type BTRow = BTCellValue[];

/** Trigger a browser download of a text payload. */
export function btDownloadText(
  filename: string,
  text: string,
  mime = "text/plain;charset=utf-8",
): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/** Trigger a browser download with a JSON payload. */
export function btDownloadJson(filename: string, value: unknown): void {
  btDownloadText(
    filename,
    JSON.stringify(value, null, 2),
    "application/json;charset=utf-8",
  );
}

/** Copy text to the clipboard. Resolves false when unsupported. */
export async function btCopyText(text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.clipboard) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Quote a CSV cell per RFC 4180. */
function btCsvCell(value: BTCellValue): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Convert headers + rows to CSV text. */
export function btToCsv(headers: string[], rows: BTRow[]): string {
  const all = [headers, ...rows].map((row) => row.map(btCsvCell).join(","));
  return all.join("\n");
}

/** Parse a CSV line into cells (handles quoted commas and doubled quotes). */
export function btParseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

/** Parse CSV text into headers + rows, skipping blank lines. */
export function btParseCsv(text: string): { headers: string[]; rows: string[][] } {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };
  const headers = btParseCsvLine(lines[0]);
  const rows = lines.slice(1).map(btParseCsvLine);
  return { headers, rows };
}

/** Escape a PostgreSQL identifier (double quotes). */
function btPgIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

/** Escape a PostgreSQL string literal (single quotes). */
function btPgLiteral(value: BTCellValue): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return `'${String(value).replace(/'/g, "''")}'`;
}

/** Build PostgreSQL INSERT statements from headers + rows. */
export function btToPgSql(
  tableName: string,
  headers: string[],
  rows: BTRow[],
): string {
  if (headers.length === 0 || rows.length === 0) return "";
  const table = btPgIdent(tableName.trim() || "generated_data");
  const columns = headers.map(btPgIdent).join(", ");
  return rows
    .map((row) => {
      const values = headers
        .map((_, index) => btPgLiteral(row[index]))
        .join(", ");
      return `INSERT INTO ${table} (${columns}) VALUES (${values});`;
    })
    .join("\n");
}

/** Produce a values matrix from array-of-objects data using the given columns. */
export function btObjectRowsToMatrix(
  columns: string[],
  objects: Array<Record<string, unknown>>,
): BTRow[] {
  return objects.map((object) =>
    columns.map((column) => {
      const value = object[column];
      if (value === null || value === undefined) return "";
      if (typeof value === "object") return JSON.stringify(value);
      return value as string | number | boolean;
    }),
  );
}

/** Serialize a saved run output to its export text. */
export function btOutputToText(
  output: Record<string, unknown> | string,
  contentType: BTSavedContentType,
): string {
  if (typeof output === "string") return output;
  if (contentType === "json") return JSON.stringify(output, null, 2);
  if (contentType === "csv" || contentType === "sql" || contentType === "text") {
    return JSON.stringify(output, null, 2);
  }
  return btStructuredToMarkdown(output);
}

function btMarkdownLabelKey(key: string): boolean {
  return (
    key === "title" ||
    key === "name" ||
    key === "label" ||
    key === "idea" ||
    key === "keyword" ||
    key === "requirement" ||
    key === "experiment" ||
    key === "question" ||
    key === "habit" ||
    key === "theme"
  );
}

function btMarkdownObjectLabel(record: Record<string, unknown>): string {
  for (const key of Object.keys(record)) {
    if (!btMarkdownLabelKey(key)) continue;
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  for (const value of Object.values(record)) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return "";
}

function btMarkdownInline(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map(btMarkdownInline).filter(Boolean).join(", ");
  }
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

function btMarkdownField(
  key: string,
  value: unknown,
  indentLevel: number,
): string[] {
  const indent = "  ".repeat(indentLevel);
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return [`${indent}- **${btTitleCase(key)}:** _None._`];
    }
    return [
      `${indent}- **${btTitleCase(key)}:**`,
      ...btMarkdownList(value, indentLevel + 1),
    ];
  }
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const entries = Object.entries(record);
    if (entries.length === 0) {
      return [`${indent}- **${btTitleCase(key)}:** _None._`];
    }
    return [
      `${indent}- **${btTitleCase(key)}:**`,
      ...btMarkdownFields(record, indentLevel + 1),
    ];
  }
  const text = btMarkdownInline(value);
  if (!text) return [];
  const continuation = "\n" + "  ".repeat(indentLevel + 1);
  return [`${indent}- **${btTitleCase(key)}:** ${text.replace(/\n/g, continuation)}`];
}

function btMarkdownFields(
  record: Record<string, unknown>,
  indentLevel: number,
): string[] {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(record)) {
    lines.push(...btMarkdownField(key, value, indentLevel));
  }
  return lines;
}

function btMarkdownList(value: unknown[], indentLevel: number): string[] {
  const indent = "  ".repeat(indentLevel);
  const lines: string[] = [];
  for (const entry of value) {
    if (entry === null || entry === undefined) continue;
    if (Array.isArray(entry)) {
      lines.push(`${indent}-`);
      lines.push(...btMarkdownList(entry, indentLevel + 1));
      continue;
    }
    if (typeof entry === "object") {
      const record = entry as Record<string, unknown>;
      const label = btMarkdownObjectLabel(record);
      const entries = Object.entries(record);
      if (label) {
        lines.push(`${indent}- **${label}**`);
        const labelFields = new Set(
          entries
            .filter(
              ([key, field]) =>
                btMarkdownLabelKey(key) &&
                typeof field === "string" &&
                field.trim() === label,
            )
            .map(([key]) => key),
        );
        for (const [key, field] of entries) {
          if (labelFields.has(key)) continue;
          lines.push(...btMarkdownField(key, field, indentLevel + 1));
        }
      } else if (entries.length > 0) {
        lines.push(`${indent}-`);
        lines.push(...btMarkdownFields(record, indentLevel + 1));
      }
      continue;
    }
    const text = btMarkdownInline(entry);
    if (text) {
      lines.push(`${indent}- ${text}`);
    }
  }
  return lines;
}

function btMarkdownBlock(value: unknown, indentLevel: number): string[] {
  if (value === null || value === undefined) return [];
  if (Array.isArray(value)) {
    if (value.length === 0) return ["_None._"];
    return btMarkdownList(value, indentLevel);
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const entries = Object.entries(record);
    if (entries.length === 0) return ["_None._"];
    return btMarkdownFields(record, indentLevel);
  }
  const text = btMarkdownInline(value);
  return text ? [text] : [];
}

/**
 * Best-effort Markdown rendering for a structured (JSON) tool result.
 * Objects become nested headings; arrays become bullet lists.
 */
export function btStructuredToMarkdown(
  value: Record<string, unknown> | string,
  depth = 0,
): string {
  if (typeof value === "string") return value;
  const lines: string[] = [];

  for (const [key, item] of Object.entries(value)) {
    const heading = "#".repeat(Math.min(6, depth + 2));
    lines.push(`${heading} ${btTitleCase(key)}`);
    lines.push(...btMarkdownBlock(item, 0));
    lines.push("");
  }

  return lines.join("\n").trim();
}

/** Convert camelCase / snake_case keys to Title Case. */
export function btTitleCase(key: string): string {
  return key
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (char) => char.toUpperCase());
}

/** Default file extension + MIME per content type. */
export function btExportFormat(contentType: BTSavedContentType): {
  extension: string;
  mime: string;
} {
  switch (contentType) {
    case "markdown":
      return { extension: "md", mime: "text/markdown;charset=utf-8" };
    case "mermaid":
      return { extension: "mmd", mime: "text/plain;charset=utf-8" };
    case "csv":
      return { extension: "csv", mime: "text/csv;charset=utf-8" };
    case "sql":
      return { extension: "sql", mime: "application/sql;charset=utf-8" };
    case "json":
      return { extension: "json", mime: "application/json;charset=utf-8" };
    default:
      return { extension: "txt", mime: "text/plain;charset=utf-8" };
  }
}

/** Build a safe export filename from a title and a content type. */
export function btExportFilename(
  title: string,
  contentType: BTSavedContentType,
): string {
  const { extension } = btExportFormat(contentType);
  return `${btSlugify(title)}.${extension}`;
}
