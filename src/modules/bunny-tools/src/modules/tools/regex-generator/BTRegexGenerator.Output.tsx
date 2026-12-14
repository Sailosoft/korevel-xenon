"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check, Copy } from "lucide-react";
import { btCopyText } from "../../../btFunctions.export";
import type { BTRegexGeneratorOutput } from "./BTRegexGenerator.Prompt";

export interface BTRegexGeneratorOutputViewProps {
  output: BTRegexGeneratorOutput;
  sampleText: string;
}

interface TestMatch {
  value: string;
  index: number;
  groups: string[];
}

export function BTRegexGeneratorOutputView({
  output,
  sampleText,
}: BTRegexGeneratorOutputViewProps) {
  const [copied, setCopied] = useState(false);
  const tester = useMemo(() => {
    const source = output.pattern;
    const flags = output.flags.replace(/[^gimsuy]/g, "");
    if (!source) return { matches: [] as TestMatch[], error: "" };
    try {
      const regex = new RegExp(source, flags.includes("g") ? flags : `${flags}g`);
      const matches: TestMatch[] = [];
      let count = 0;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(sampleText)) !== null && count < 200) {
        matches.push({
          value: match[0],
          index: match.index,
          groups: match.slice(1).map((group) => group ?? ""),
        });
        count += 1;
        if (match[0].length === 0) regex.lastIndex += 1;
      }
      return { matches, error: "" };
    } catch (error) {
      return {
        matches: [] as TestMatch[],
        error: error instanceof Error ? error.message : "Invalid pattern for JavaScript.",
      };
    }
  }, [output.pattern, output.flags, sampleText]);

  const fullPattern = `${output.pattern}${output.flags ? `/${output.flags}` : ""}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-[#ece2d0] bg-[#fbf7ef] p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <code className="break-all text-sm text-[#2a2118]">
            /{output.pattern}/{output.flags}
          </code>
          <button
            type="button"
            onClick={async () => {
              if (await btCopyText(fullPattern)) {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1600);
              }
            }}
            className="flex items-center gap-1 rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="mt-1 text-[11px] text-[#8a7960]">Flavor: {output.flavor}</p>
      </div>

      {output.warnings.length > 0 && (
        <section className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <p className="mb-1 flex items-center gap-1 font-semibold">
            <AlertTriangle className="h-3.5 w-3.5" /> Warnings
          </p>
          <ul className="flex flex-col gap-1">
            {output.warnings.map((warning, index) => (
              <li key={`${warning}-${index}`}>• {warning}</li>
            ))}
          </ul>
        </section>
      )}

      {output.explanation.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Explanation</h3>
          <div className="flex flex-col gap-1.5">
            {output.explanation.map((item, index) => (
              <div
                key={`${item.part}-${index}`}
                className="flex flex-wrap items-baseline gap-2 rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1.5 text-xs"
              >
                <code className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-900">
                  {item.part}
                </code>
                <span className="text-[#5a4630]">{item.meaning}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {output.captureGroups.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Capture groups</h3>
          <ul className="flex flex-col gap-1 text-xs text-[#5a4630]">
            {output.captureGroups.map((group, index) => (
              <li key={`${group.name}-${index}`}>
                <code>{group.name}</code> — {group.description}
              </li>
            ))}
          </ul>
        </section>
      )}

      {output.extractionRules.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Extraction rules</h3>
          <div className="flex flex-col gap-1.5">
            {output.extractionRules.map((rule, index) => (
              <div
                key={`${rule.field}-${index}`}
                className="rounded-lg border border-[#ece2d0] bg-white p-2 text-xs"
              >
                <p className="font-semibold text-[#2a2118]">{rule.field}</p>
                {rule.pattern && (
                  <code className="break-all text-[11px] text-amber-800">{rule.pattern}</code>
                )}
                {rule.description && (
                  <p className="mt-1 text-[#5a4630]">{rule.description}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {sampleText.trim() && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">
            Test against sample ({tester.matches.length} match{tester.matches.length === 1 ? "" : "es"})
          </h3>
          {tester.error ? (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              Could not run in JavaScript: {tester.error}
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {tester.matches.length === 0 && (
                <p className="text-xs text-[#8a7960]">No matches in the sample text.</p>
              )}
              {tester.matches.map((match, index) => (
                <div key={index} className="rounded-lg bg-[#fbf7ef] px-2.5 py-1.5 text-xs">
                  <code className="font-semibold text-[#2a2118]">{match.value}</code>
                  {match.groups.length > 0 && (
                    <span className="ml-2 text-[#8a7960]">
                      groups: {match.groups.map((group) => `"${group}"`).join(", ")}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {output.examples.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Examples</h3>
          <div className="flex flex-col gap-1.5">
            {output.examples.map((example, index) => (
              <div key={index} className="rounded-lg border border-[#ece2d0] bg-white p-2 text-xs">
                <p className="whitespace-pre-wrap text-[#5a4630]">{example.input}</p>
                {example.matches.length > 0 && (
                  <p className="mt-1 text-[#2a2118]">
                    Matches: {example.matches.join(", ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {output.edgeCases.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">Edge cases</h3>
          <ul className="flex flex-col gap-1">
            {output.edgeCases.map((item, index) => (
              <li key={`${item}-${index}`} className="flex items-start gap-2 text-xs text-[#5a4630]">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default BTRegexGeneratorOutputView;
