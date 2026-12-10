// ─── HelixAIUtil ─────────────────────────────────────────────────────────────
// Static utility class for LLM JSON response extraction, repair, and parsing.

export default class HelixAIUtil {
  // ── JSON extraction ────────────────────────────────────────────────────────

  /**
   * Extract the outermost JSON object (`{…}`) from a raw text response.
   * Handles preamble text, trailing text, and multiple JSON objects by finding
   * only the first complete top-level balanced brace pair, correctly tracking
   * string literals so that braces inside strings are ignored.
   */
  static extractJSONObject(raw: string): string {
    const start = raw.indexOf("{");
    if (start === -1) return raw;

    let depth = 0;
    let inString = false;
    let escape = false;
    let end = -1;

    for (let i = start; i < raw.length; i++) {
      const ch = raw[i];
      if (escape) {
        escape = false;
        continue;
      }
      if (ch === "\\" && inString) {
        escape = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (!inString) {
        if (ch === "{") depth++;
        else if (ch === "}") {
          depth--;
          if (depth === 0) {
            end = i + 1;
            break;
          }
        }
      }
    }

    return end !== -1 ? raw.slice(start, end) : raw;
  }

  // ── JSON repair ────────────────────────────────────────────────────────────

  /**
   * Attempt to repair common JSON formatting issues that LLMs produce.
   * Returns the repaired string (which may still not parse correctly).
   */
  static repairJSON(raw: string): string {
    let cleaned = raw;

    // 1. Strip markdown code-block fences (```json … ``` or ``` … ```)
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/i, "");
    cleaned = cleaned.replace(/\n?```\s*$/i, "");

    // 2. Remove BOM and zero-width characters
    cleaned = cleaned.replace(/[\uFEFF\u200B-\u200F\u2028-\u2029]/g, "");

    // 3. Remove trailing commas before } or ]
    cleaned = cleaned.replace(/,\s*([}\]])/g, "$1");

    // 4. Escape raw control characters inside string literals
    cleaned = HelixAIUtil.escapeControlChars(cleaned);

    // 5. Remove comments (// and /* */) outside strings
    const parts: string[] = [];
    let i = 0;
    let inStr = false;
    let esc = false;
    let buffer = "";

    while (i < cleaned.length) {
      const ch = cleaned[i];
      if (esc) {
        buffer += ch;
        esc = false;
        i++;
        continue;
      }
      if (ch === "\\" && inStr) {
        buffer += ch;
        esc = true;
        i++;
        continue;
      }
      if (ch === '"') {
        inStr = !inStr;
        buffer += ch;
        i++;
        continue;
      }

      if (!inStr) {
        // Single-line comment //
        if (ch === "/" && cleaned[i + 1] === "/") {
          parts.push(buffer);
          buffer = "";
          const nl = cleaned.indexOf("\n", i + 2);
          i = nl !== -1 ? nl + 1 : cleaned.length;
          continue;
        }
        // Multi-line comment /* */
        if (ch === "/" && cleaned[i + 1] === "*") {
          parts.push(buffer);
          buffer = "";
          const endC = cleaned.indexOf("*/", i + 2);
          i = endC !== -1 ? endC + 2 : cleaned.length;
          continue;
        }
      }

      buffer += ch;
      i++;
    }
    parts.push(buffer);
    cleaned = parts.join("");

    return cleaned.trim();
  }

  /**
   * Escape raw control characters that appear inside string literals.
   * LLMs occasionally emit literal newlines/tabs instead of `\n`/`\t`, which
   * makes otherwise valid-looking JSON fail `JSON.parse`.
   */
  static escapeControlChars(json: string): string {
    let out = "";
    let inString = false;
    let escape = false;

    for (let i = 0; i < json.length; i++) {
      const ch = json[i];

      if (escape) {
        out += ch;
        escape = false;
        continue;
      }
      if (ch === "\\" && inString) {
        out += ch;
        escape = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        out += ch;
        continue;
      }
      if (inString) {
        const code = ch.charCodeAt(0);
        if (ch === "\n") {
          out += "\\n";
          continue;
        }
        if (ch === "\r") {
          out += "\\r";
          continue;
        }
        if (ch === "\t") {
          out += "\\t";
          continue;
        }
        if (ch === "\b") {
          out += "\\b";
          continue;
        }
        if (ch === "\f") {
          out += "\\f";
          continue;
        }
        if (code < 0x20) {
          out += "\\u" + code.toString(16).padStart(4, "0");
          continue;
        }
      }
      out += ch;
    }

    return out;
  }

  /**
   * Fix unquoted object keys (e.g. `{ title: "foo" }` → `{ "title": "foo" }`).
   * Only applies to property-key positions (before a colon).
   */
  static fixUnquotedKeys(json: string): string {
    return json.replace(
      /(\{|\,)\s*([a-zA-Z_$][a-zA-Z0-9_$]*)\s*:/g,
      '$1 "$2":',
    );
  }

  /**
   * Complete a JSON document that was cut off mid-stream (e.g. the model hit
   * its output-token limit). Tracks open strings and containers, then closes
   * the trailing string and every unterminated object/array. When the cut
   * leaves a dangling key or partial member, progressively trims back to the
   * last structural boundary (`,`/`{`/`[`) and retries.
   *
   * Returns the repaired JSON string, or `null` if no salvageable prefix exists.
   */
  static repairTruncatedJSON(raw: string): string | null {
    const start = raw.indexOf("{");
    if (start === -1) return null;

    let candidate = raw.slice(start);

    for (let attempt = 0; attempt < 1000 && candidate.length > 0; attempt++) {
      const completed = HelixAIUtil.closeOpenJSON(candidate);
      if (completed !== null) {
        try {
          JSON.parse(completed);
          return completed;
        } catch {
          /* fall through and trim */
        }
      }

      const cut = HelixAIUtil.lastStructuralBoundary(candidate);
      if (cut <= 0) break;

      candidate =
        candidate[cut] === ","
          ? candidate.slice(0, cut)
          : candidate.slice(0, cut + 1);
    }

    return null;
  }

  /** Close a truncated JSON fragment's string/containers, or `null` if it ends in a dangling key. */
  private static closeOpenJSON(src: string): string | null {
    const stack: string[] = [];
    let inString = false;
    let escape = false;

    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (escape) {
        escape = false;
        continue;
      }
      if (inString) {
        if (ch === "\\") escape = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') {
        inString = true;
        continue;
      }
      if (ch === "{") stack.push("}");
      else if (ch === "[") stack.push("]");
      else if (ch === "}" || ch === "]") {
        if (stack.length === 0) return src.slice(0, i + 1);
        stack.pop();
      }
    }

    let out = src;
    if (escape) out = out.slice(0, -1);
    if (inString) out += '"';
    out = out.replace(/[,\s]+$/, "");
    if (out.length === 0 || out.endsWith(":")) return null;
    if (stack.length === 0) return out;

    out += stack.slice().reverse().join("");
    return out;
  }

  /** Index of the last `,`, `{`, or `[` outside string literals. */
  private static lastStructuralBoundary(src: string): number {
    let inString = false;
    let escape = false;
    let last = -1;

    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (escape) {
        escape = false;
        continue;
      }
      if (inString) {
        if (ch === "\\") escape = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') {
        inString = true;
        continue;
      }
      if (ch === "," || ch === "{" || ch === "[") last = i;
    }

    return last;
  }

  // ── Safe parse with multiple fallback strategies ───────────────────────────

  /**
   * Attempt to parse JSON with progressively more aggressive recovery:
   *
   *   1. Standard `JSON.parse`
   *   2. Repair common issues and retry
   *   3. Extract JSON object from surrounding text and retry
   *   4. Extract from original, repair, retry
   *   5. Fix unquoted keys and retry
   *   6. Complete a truncated (unterminated) document and retry
   */
  static safeJSONParse<T>(
    raw: string,
  ): { success: true; data: T } | { success: false; error: string } {
    // Strategy 1 – direct
    try {
      return { success: true, data: JSON.parse(raw) as T };
    } catch {
      /* fall through */
    }

    // Strategy 2 – repair + parse
    const repaired = HelixAIUtil.repairJSON(raw);
    if (repaired !== raw) {
      try {
        return { success: true, data: JSON.parse(repaired) as T };
      } catch {
        /* fall through */
      }
    }

    // Strategy 3 – extract from repaired + parse
    const extracted = HelixAIUtil.extractJSONObject(repaired);
    if (extracted !== repaired) {
      try {
        return { success: true, data: JSON.parse(extracted) as T };
      } catch {
        /* fall through */
      }
    }

    // Strategy 4 – extract from original, repair, parse
    const extractedOriginal = HelixAIUtil.extractJSONObject(raw);
    const repairedExtracted = HelixAIUtil.repairJSON(extractedOriginal);
    if (repairedExtracted !== extracted) {
      try {
        return { success: true, data: JSON.parse(repairedExtracted) as T };
      } catch {
        /* fall through */
      }
    }

    // Strategy 5 – fix unquoted keys
    try {
      const fixedKeys = HelixAIUtil.fixUnquotedKeys(repairedExtracted);
      return { success: true, data: JSON.parse(fixedKeys) as T };
    } catch {
      /* fall through */
    }

    // Strategy 6 – complete a truncated document (e.g. output-token cut-off)
    const truncated =
      HelixAIUtil.repairTruncatedJSON(repaired) ??
      HelixAIUtil.repairTruncatedJSON(raw);
    if (truncated !== null) {
      try {
        return { success: true, data: JSON.parse(truncated) as T };
      } catch {
        /* fall through */
      }
    }

    return {
      success: false,
      error:
        `Failed to parse JSON after all recovery attempts ` +
        `(response length: ${raw.length}). ` +
        `First 500 chars: ${raw.slice(0, 500)}. ` +
        `Last 500 chars: ${raw.slice(-500)}`,
    };
  }
}
