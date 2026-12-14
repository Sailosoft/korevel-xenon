// BTAppEditor.Patch.ts — pure helpers for metadata reconciliation, targeted
// excerpt building (first/last 10 matching lines), patch application, and the
// isolated iframe preview document.

import { BT_LIMITS, btTruncate } from "../../../btFunctions";
import type {
  BTAppEditorFileExcerpt,
  BTAppEditorFiles,
  BTAppEditorMeta,
  BTAppEditorPatch,
} from "./BTAppEditor.Types";

export interface BTAppEditorExcerpts {
  files: BTAppEditorFileExcerpt[];
  metaSummary: string;
}

export interface BTAppEditorPatchResult {
  files: BTAppEditorFiles;
  applied: BTAppEditorPatch[];
  conflicts: Array<{ patch: BTAppEditorPatch; reason: string }>;
}

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "this", "that", "make", "into", "from", "have",
  "should", "when", "then", "button", "add", "fix", "change", "update", "please",
]);

function instructionTerms(instruction: string): string[] {
  return Array.from(
    new Set(
      instruction
        .toLowerCase()
        .split(/[^a-z0-9_-]+/)
        .filter((word) => word.length >= 3 && !STOP_WORDS.has(word)),
    ),
  );
}

/** Reconcile AI metadata with IDs/functions actually present in the files. */
export function btReconcileAppEditorMeta(
  files: BTAppEditorFiles,
  meta?: Partial<BTAppEditorMeta>,
): BTAppEditorMeta {
  const existingUi = new Map(
    (meta?.uiMeta ?? []).map((item) => [item.id, item.purpose]),
  );
  const ids = new Set<string>();
  for (const match of files.ui.matchAll(/\b(?:id|data-bt-id)\s*=\s*["']([^"']+)["']/gi)) {
    if (match[1]) ids.add(match[1]);
  }
  const existingLogic = new Map(
    (meta?.logicMeta ?? []).map((item) => [item.name, item]),
  );
  const functions = new Set<string>();
  for (const match of files.logic.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/g)) {
    functions.add(match[1]);
    if (!existingLogic.has(match[1])) {
      existingLogic.set(match[1], {
        name: match[1],
        parameters: match[2].trim(),
        purpose: "Logic function",
      });
    }
  }

  return {
    uiMeta: Array.from(ids).map((id) => ({
      id,
      purpose: existingUi.get(id) || "UI element",
    })),
    logicMeta: Array.from(functions).map((name) => {
      const entry = existingLogic.get(name);
      return {
        name,
        parameters: entry?.parameters ?? "",
        purpose: entry?.purpose ?? "Logic function",
      };
    }),
  };
}

/**
 * Build targeted excerpts for refinement. Each file is summarized by metadata
 * and the first 10 + last 10 matching lines (with line numbers); the whole file
 * is never sent. Files with no matching lines get only a small head/tail slice.
 */
export function btBuildEditorExcerpts(
  files: BTAppEditorFiles,
  instruction: string,
  meta: BTAppEditorMeta,
): BTAppEditorExcerpts {
  const baseTerms = instructionTerms(instruction);
  const metaTerms = [
    ...meta.uiMeta.map((item) => item.id),
    ...meta.logicMeta.map((item) => item.name),
  ].filter((term) => instruction.toLowerCase().includes(term.toLowerCase()));
  const terms = Array.from(new Set([...baseTerms, ...metaTerms.map((t) => t.toLowerCase())]));

  const buildForFile = (
    file: keyof BTAppEditorFiles,
    content: string,
  ): BTAppEditorFileExcerpt => {
    const lines = content.replace(/\r\n/g, "\n").split("\n");
    const matched: number[] = [];
    lines.forEach((line, index) => {
      const lower = line.toLowerCase();
      if (terms.some((term) => lower.includes(term))) matched.push(index);
    });

    let include: number[];
    let omittedCount = 0;
    if (matched.length === 0) {
      const head = lines.slice(0, 3).map((_, index) => index);
      const tail = lines
        .slice(Math.max(0, lines.length - 3))
        .map((_, index) => Math.max(0, lines.length - 3) + index);
      include = Array.from(new Set([...head, ...tail]));
      omittedCount = Math.max(0, lines.length - include.length);
    } else if (matched.length <= 20) {
      include = matched;
    } else {
      include = Array.from(
        new Set([...matched.slice(0, 10), ...matched.slice(-10)]),
      ).sort((a, b) => a - b);
      omittedCount = matched.length - include.length;
    }

    let excerpt = include
      .map((index) => `${index + 1}: ${lines[index]}`)
      .join("\n");
    excerpt = btTruncate(excerpt, BT_LIMITS.appEditorExcerptChars);
    return {
      file,
      totalLines: lines.length,
      matchedCount: matched.length,
      includedLines: include.map((index) => index + 1),
      omittedCount,
      excerpt,
    };
  };

  return {
    files: [
      buildForFile("ui", files.ui),
      buildForFile("css", files.css),
      buildForFile("logic", files.logic),
    ],
    metaSummary: JSON.stringify(meta),
  };
}

export function btFormatEditorExcerptsContext(excerpts: BTAppEditorExcerpts): string {
  const metaBlock = `## Cross-file metadata\n\n${excerpts.metaSummary}`;
  const fileBlocks = excerpts.files.map(
    (excerpt) =>
      `## File: ${excerpt.file} (${excerpt.totalLines} lines total, ${excerpt.matchedCount} matched, showing ${excerpt.includedLines.length} line(s), ${excerpt.omittedCount} omitted)\n\n${excerpt.excerpt}`,
  );
  return [metaBlock, ...fileBlocks].join("\n\n").slice(0, BT_LIMITS.appEditorFileChars);
}

export function btApplyAppEditorPatches(
  files: BTAppEditorFiles,
  patches: BTAppEditorPatch[],
): BTAppEditorPatchResult {
  const next: BTAppEditorFiles = { ...files };
  const applied: BTAppEditorPatch[] = [];
  const conflicts: Array<{ patch: BTAppEditorPatch; reason: string }> = [];

  for (const patch of patches) {
    if (!patch.find || patch.find === patch.replace) {
      conflicts.push({ patch, reason: "Patch anchor is empty or unchanged." });
      continue;
    }
    const current = next[patch.file] ?? "";
    const normalizedCurrent = current.replace(/\r\n/g, "\n");
    const normalizedFind = patch.find.replace(/\r\n/g, "\n");
    const first = normalizedCurrent.indexOf(normalizedFind);
    if (first === -1) {
      conflicts.push({ patch, reason: "Anchor not found in the current file." });
      continue;
    }
    if (normalizedCurrent.indexOf(normalizedFind, first + 1) !== -1) {
      conflicts.push({ patch, reason: "Anchor matched multiple locations." });
      continue;
    }
    next[patch.file] =
      normalizedCurrent.slice(0, first) +
      patch.replace.replace(/\r\n/g, "\n") +
      normalizedCurrent.slice(first + normalizedFind.length);
    applied.push(patch);
  }

  return { files: next, applied, conflicts };
}

/** Build the isolated preview document for the sandboxed iframe. */
export function btBuildAppPreviewHtml(files: BTAppEditorFiles): string {
  const safeLogic = files.logic.replace(/<\/script/gi, "<\\/script");
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
${files.css}
</style>
</head>
<body>
${files.ui}
<script>
window.addEventListener("error", function (event) {
  try { parent.postMessage({ type: "bt-app-error", message: event.message || "Runtime error" }, "*"); } catch (_) {}
});
window.addEventListener("unhandledrejection", function (event) {
  try { parent.postMessage({ type: "bt-app-error", message: String(event.reason || "Unhandled rejection") }, "*"); } catch (_) {}
});
try {
${safeLogic}
} catch (error) {
  try { parent.postMessage({ type: "bt-app-error", message: String(error && error.message ? error.message : error) }, "*"); } catch (_) {}
}
</script>
</body>
</html>`;
}
