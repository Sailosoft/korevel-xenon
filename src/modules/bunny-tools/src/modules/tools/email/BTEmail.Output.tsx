"use client";

// BTEmail.Output.tsx — custom live-result renderer for the Email tool.
//
// Also used by `BTSavedOutputView` to re-render saved runs with the same
// layout, both in the feature page and in the Library.

import { useEffect, useState } from "react";
import { registerBuiltinAdapters, RenderView } from "@/src/modules/render";
import { BTInlineCopyButton } from "../../shared/BTStructuredView";
import type { BTEmailResult } from "./BTEmail.Prompt";

let btEmailAdaptersRegistered = false;

/** Strip the most common markdown markers for plain-text copy/export. */
export function btStripMarkdown(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/`{1,3}([^`]+)`{1,3}/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .trim();
}

/**
 * Markdown treats single newlines as soft breaks and collapses them into a
 * space. Email bodies rely on line breaks, so convert every newline into a
 * Markdown hard break (two trailing spaces) before rendering.
 */
function btMarkdownPreserveBreaks(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/\n/g, "  \n");
}

function BTEmailBody({
  body,
  plainText,
}: {
  body: string;
  plainText: boolean;
}) {
  if (plainText) {
    return (
      <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#2a2118]">
        {body}
      </div>
    );
  }
  return (
    <RenderView format="markdown" content={btMarkdownPreserveBreaks(body)} />
  );
}

export interface BTEmailOutputProps {
  result: BTEmailResult;
  plainText: boolean;
}

export function BTEmailOutput({ result, plainText }: BTEmailOutputProps) {
  const [selectedTone, setSelectedTone] = useState(0);

  useEffect(() => {
    if (btEmailAdaptersRegistered) return;
    registerBuiltinAdapters();
    btEmailAdaptersRegistered = true;
  }, []);

  if (result.mode === "standard") {
    const copyText = plainText ? btStripMarkdown(result.text) : result.text;
    return (
      <div className="flex flex-col gap-3">
        <div className="flex justify-end">
          <BTInlineCopyButton text={copyText} label="Copy email" />
        </div>
        <div className="whitespace-pre-wrap rounded-xl border border-[#ece2d0] bg-white p-4 text-sm leading-relaxed text-[#2a2118]">
          {result.text}
        </div>
      </div>
    );
  }

  if (result.mode === "structured") {
    const copyText = plainText
      ? btStripMarkdown(result.body)
      : result.body;
    return (
      <div className="flex flex-col gap-3">
        <div className="rounded-xl border border-[#ece2d0] bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8a7960]">
            Subject
          </p>
          <p className="mt-0.5 text-sm font-semibold text-[#2a2118]">
            {result.subject || "(no subject)"}
          </p>
        </div>
        <div className="rounded-xl border border-[#ece2d0] bg-white p-4">
          <BTEmailBody body={result.body} plainText={plainText} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <details className="text-xs text-[#8a7960]">
            <summary className="cursor-pointer font-medium text-[#5a4630]">
              Explanation
            </summary>
            <p className="mt-2 whitespace-pre-wrap">{result.explanation}</p>
          </details>
          <BTInlineCopyButton text={copyText} label="Copy email" />
        </div>
      </div>
    );
  }

  const options = result.options;
  const safeIndex = Math.min(selectedTone, Math.max(0, options.length - 1));
  const selected = options[safeIndex];
  const selectedCopy = selected
    ? plainText
      ? btStripMarkdown(selected.body)
      : selected.body
    : "";

  return (
    <div className="flex flex-col gap-3">
      {result.explanation && (
        <p className="text-xs text-[#8a7960]">{result.explanation}</p>
      )}
      <div className="grid grid-cols-1 gap-3">
        {options.map((option, index) => {
          const active = index === safeIndex;
          return (
            <button
              key={`${option.tone}-${index}`}
              type="button"
              onClick={() => setSelectedTone(index)}
              className={`rounded-xl border p-4 text-left transition-colors ${
                active
                  ? "border-amber-500 bg-amber-50 ring-1 ring-amber-400"
                  : "border-[#ece2d0] bg-white hover:border-amber-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                  {option.tone}
                </span>
                {active && (
                  <span className="text-[10px] font-medium text-amber-700">
                    Selected
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm font-semibold text-[#2a2118]">
                {option.subject || "(no subject)"}
              </p>
              <p className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap text-sm text-[#5a4630]">
                {option.body}
              </p>
            </button>
          );
        })}
      </div>
      {selected && (
        <div className="flex justify-end">
          <BTInlineCopyButton
            text={selectedCopy}
            label={`Copy ${selected.tone} version`}
          />
        </div>
      )}
    </div>
  );
}

export default BTEmailOutput;
