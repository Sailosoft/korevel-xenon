"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { btCopyText } from "../../../btFunctions.export";

export interface BTPromptRefinerOutputViewProps {
  prompt: string;
  changes?: string[];
  suggestions?: string[];
}

export function BTPromptRefinerOutputView({
  prompt,
  changes = [],
  suggestions = [],
}: BTPromptRefinerOutputViewProps) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#2a2118]">Refined prompt</h2>
        <button
          type="button"
          onClick={async () => {
            if (await btCopyText(prompt)) {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            }
          }}
          className="flex items-center gap-1 rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy prompt"}
        </button>
      </div>
      <pre className="bt-scroll max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-[#ece2d0] bg-[#fbf7ef] p-4 text-xs text-[#3a2f22]">
        {prompt}
      </pre>
      {changes.length > 0 && (
        <section>
          <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#8a7960]">
            Changes
          </h3>
          <ul className="flex flex-col gap-1">
            {changes.map((change, index) => (
              <li key={`${change}-${index}`} className="flex items-start gap-2 text-xs text-[#5a4630]">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
                <span>{change}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {suggestions.length > 0 && (
        <section>
          <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#8a7960]">
            Suggested next refinements
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map((suggestion, index) => (
              <span
                key={`${suggestion}-${index}`}
                className="rounded-full border border-[#ece2d0] bg-white px-2.5 py-1 text-[11px] text-[#5a4630]"
              >
                {suggestion}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default BTPromptRefinerOutputView;
