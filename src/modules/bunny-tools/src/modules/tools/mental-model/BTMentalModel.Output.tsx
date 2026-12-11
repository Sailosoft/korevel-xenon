"use client";

// BTMentalModel.Output.tsx — decision workspace result: recommendation,
// interactive weighted matrix, outside-view sections, and Decision Brief.
// Reused for saved runs via `BTSavedOutputView`.

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  BarChart3,
  Check,
  Copy,
  Download,
  FileText,
  Lightbulb,
  ListChecks,
  Scale,
  ShieldAlert,
  Target,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { registerBuiltinAdapters, RenderView } from "@/src/modules/render";
import { btCopyText, btDownloadText, btExportFilename } from "../../../btFunctions.export";
import type {
  BTDecisionCriterion,
  BTMentalModelInput,
  BTMentalModelOption,
  BTMentalModelOutput,
} from "./BTMentalModel.Prompt";
import { btMentalModelToBrief } from "./BTMentalModel.Brief";
import {
  btClampScore,
  btClampWeight,
  btNormalizeCriterionLabel,
  btRankOptions,
  btWeightedPercent,
} from "./BTMentalModel.Score";

let btMentalModelAdaptersRegistered = false;

function btRegisterAdapters(): void {
  if (btMentalModelAdaptersRegistered) return;
  registerBuiltinAdapters();
  btMentalModelAdaptersRegistered = true;
}

function splitLines(value: string | undefined): string[] {
  return (value ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function deriveCriteria(
  criteria: BTDecisionCriterion[] | undefined,
  options: BTMentalModelOption[],
): BTDecisionCriterion[] {
  if (criteria && criteria.length > 0) {
    return criteria.map((criterion, index) => ({
      id: criterion.id?.trim() || `criterion-${index}`,
      label: criterion.label?.trim() || `Criterion ${index + 1}`,
      weight: btClampWeight(criterion.weight),
    }));
  }

  const labels: string[] = [];
  for (const option of options) {
    for (const score of option.criterionScores ?? []) {
      const label = score.criterion?.trim();
      if (label && !labels.includes(label)) labels.push(label);
    }
  }
  return labels.map((label, index) => ({
    id: `derived-${index}`,
    label,
    weight: 3,
  }));
}

function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

function Section({
  title,
  icon: Icon,
  hint,
  children,
}: {
  title: string;
  icon: LucideIcon;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#ece2d0] bg-white p-4">
      <div className="mb-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-[#2a2118]">
          <Icon className="h-4 w-4 text-amber-600" />
          {title}
        </h3>
        {hint && <p className="mt-0.5 text-[11px] text-[#8a7960]">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function BulletList({ items }: { items: string[] }) {
  if (items.length === 0) return <p className="text-xs text-[#8a7960]">None.</p>;
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((item, index) => (
        <li
          key={`${item}-${index}`}
          className="flex items-start gap-2 text-sm text-[#5a4630]"
        >
          <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export interface BTMentalModelOutputViewProps {
  output: BTMentalModelOutput;
  criteria?: BTDecisionCriterion[];
  input?: Partial<BTMentalModelInput> | null;
}

export function BTMentalModelOutputView({
  output,
  criteria,
  input,
}: BTMentalModelOutputViewProps) {
  useEffect(() => {
    btRegisterAdapters();
  }, []);

  const options = useMemo(() => output.options ?? [], [output.options]);
  const baseCriteria = useMemo(
    () => deriveCriteria(criteria, options),
    [criteria, options],
  );

  // Weight tweaks are scoped to the current output so a new run starts fresh
  // without a state-resetting effect.
  const [weightState, setWeightState] = useState<{
    key: BTMentalModelOutput;
    weights: Record<string, number>;
  }>({ key: output, weights: {} });

  const overrides = useMemo(
    () => (weightState.key === output ? weightState.weights : {}),
    [weightState, output],
  );

  const setWeightOverride = (id: string, value: number) => {
    setWeightState((previous) => {
      const weights = previous.key === output ? previous.weights : {};
      return { key: output, weights: { ...weights, [id]: value } };
    });
  };

  const effectiveCriteria = useMemo(
    () =>
      baseCriteria.map((criterion) => ({
        ...criterion,
        weight: overrides[criterion.id] ?? criterion.weight,
      })),
    [baseCriteria, overrides],
  );

  const ranked = useMemo(
    () => btRankOptions(effectiveCriteria, options),
    [effectiveCriteria, options],
  );

  const hasCriterionScores = options.some(
    (option) => (option.criterionScores?.length ?? 0) > 0,
  );

  const confidence =
    typeof output.confidence === "number"
      ? Math.round(output.confidence)
      : typeof input?.confidence === "number"
        ? Math.round(input.confidence)
        : null;

  const killCriteria =
    output.killCriteria && output.killCriteria.length > 0
      ? output.killCriteria
      : splitLines(input?.killCriteria);

  const brief = useMemo(
    () => btMentalModelToBrief(input, output, effectiveCriteria),
    [input, output, effectiveCriteria],
  );

  const [copied, setCopied] = useState(false);
  const copyBrief = async () => {
    if (await btCopyText(brief)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };
  const downloadBrief = () => {
    const title = input?.decision?.trim() || "Decision Brief";
    btDownloadText(
      btExportFilename(title, "markdown"),
      brief,
      "text/markdown;charset=utf-8",
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {output.recommendedOption?.trim() && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-800">
              <Target className="h-4 w-4" />
              Recommendation
            </span>
            {confidence !== null && (
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#7a5b1e]">
                {confidence}% confidence
              </span>
            )}
          </div>
          <p className="mt-2 text-base font-bold text-[#2a2118]">
            {output.recommendedOption}
          </p>
        </div>
      )}

      {(output.recommendation?.trim() ||
        (output.conditions?.length ?? 0) > 0 ||
        (output.whatWouldChangeIt?.length ?? 0) > 0 ||
        killCriteria.length > 0) && (
        <Section title="Why this recommendation" icon={Target}>
          {output.recommendation?.trim() && (
            <RenderView format="markdown" content={output.recommendation} />
          )}
          {(output.conditions?.length ?? 0) > 0 && (
            <div className="mt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8a7960]">
                Conditions
              </p>
              <BulletList items={output.conditions ?? []} />
            </div>
          )}
          {(output.whatWouldChangeIt?.length ?? 0) > 0 && (
            <div className="mt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8a7960]">
                What would change it
              </p>
              <BulletList items={output.whatWouldChangeIt ?? []} />
            </div>
          )}
          {killCriteria.length > 0 && (
            <div className="mt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8a7960]">
                Kill criteria
              </p>
              <BulletList items={killCriteria} />
            </div>
          )}
        </Section>
      )}

      {options.length > 0 && (
        <Section
          title="Decision matrix"
          icon={BarChart3}
          hint="Move a weight to re-rank instantly. Weights are display-only; re-run or save to keep them."
        >
          {effectiveCriteria.length > 0 && (
            <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {effectiveCriteria.map((criterion) => (
                <label
                  key={criterion.id}
                  className="flex items-center gap-2 rounded-lg border border-[#ece2d0] bg-[#fffdf8] px-2 py-1.5"
                >
                  <span className="min-w-0 flex-1 truncate text-xs text-[#5a4630]">
                    {criterion.label}
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={criterion.weight}
                    onChange={(event) =>
                      setWeightOverride(
                        criterion.id,
                        Number(event.target.value),
                      )
                    }
                    className="w-24 accent-amber-500"
                  />
                  <span className="w-5 text-right text-[11px] font-semibold text-amber-700">
                    {criterion.weight}
                  </span>
                </label>
              ))}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-xs">
              <thead>
                <tr className="text-left text-[#8a7960]">
                  <th className="py-1.5 pr-3 font-semibold">Option</th>
                  {hasCriterionScores
                    ? effectiveCriteria.map((criterion) => (
                        <th
                          key={criterion.id}
                          className="px-2 py-1.5 text-center font-semibold"
                        >
                          {criterion.label}
                        </th>
                      ))
                    : (
                      <th className="px-2 py-1.5 font-semibold">Score</th>
                    )}
                  <th className="px-2 py-1.5 text-center font-semibold">
                    Weighted
                  </th>
                  <th className="px-2 py-1.5 text-center font-semibold">Rank</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((row) => {
                  const option = options[row.index];
                  if (!option) return null;
                  const entryByLabel = new Map(
                    (option.criterionScores ?? []).map((entry) => [
                      btNormalizeCriterionLabel(entry.criterion),
                      entry,
                    ]),
                  );
                  const percent = btWeightedPercent(row.weighted);
                  return (
                    <tr
                      key={`${option.option}-${row.index}`}
                      className="border-t border-[#f1e8d8] align-top"
                    >
                      <td className="py-2 pr-3">
                        <p className="font-medium text-[#2a2118]">
                          {option.option}
                        </p>
                        {option.description && (
                          <p className="mt-0.5 text-[11px] text-[#8a7960]">
                            {option.description}
                          </p>
                        )}
                      </td>
                      {hasCriterionScores ? (
                        effectiveCriteria.map((criterion, criterionIndex) => {
                          const entry =
                            entryByLabel.get(
                              btNormalizeCriterionLabel(criterion.label),
                            ) ?? option.criterionScores?.[criterionIndex];
                          const score = entry
                            ? btClampScore(entry.score)
                            : undefined;
                          return (
                            <td
                              key={criterion.id}
                              title={entry?.rationale}
                              className="px-2 py-2 text-center text-[#5a4630]"
                            >
                              {score === undefined ? "—" : formatScore(score)}
                            </td>
                          );
                        })
                      ) : (
                        <td className="px-2 py-2 text-center text-[#5a4630]">
                          {option.score ?? "—"}
                        </td>
                      )}
                      <td className="px-2 py-2 text-center font-semibold text-[#2a2118]">
                        {percent === null ? "—" : percent}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {row.rank > 0 ? (
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500/20 px-1.5 text-[11px] font-bold text-amber-800">
                            {row.rank}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-[#8a7960]">
            Each score is 0–10 per criterion; Weighted is normalized to 0–100.
          </p>
        </Section>
      )}

      {output.firstPrinciples.length > 0 && (
        <Section title="First principles" icon={Lightbulb}>
          <BulletList items={output.firstPrinciples} />
        </Section>
      )}

      {output.assumptions.length > 0 && (
        <Section
          title="Assumptions to test"
          icon={ListChecks}
          hint="Cheap tests you can run before committing."
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {output.assumptions.map((assumption, index) => (
              <div
                key={`${assumption.assumption}-${index}`}
                className="rounded-lg bg-[#fbf7ef] p-3"
              >
                <p className="text-sm font-medium text-[#2a2118]">
                  {assumption.assumption}
                </p>
                {assumption.test && (
                  <p className="mt-1 text-xs text-[#8a7960]">
                    <span className="font-semibold text-amber-700">Test: </span>
                    {assumption.test}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      {output.baseRates && output.baseRates.length > 0 && (
        <Section
          title="Outside view / base rates"
          icon={TrendingUp}
          hint="What usually happens in comparable decisions."
        >
          <div className="flex flex-col gap-2">
            {output.baseRates.map((baseRate, index) => (
              <div
                key={`${baseRate.referenceClass}-${index}`}
                className="rounded-lg border border-[#ece2d0] bg-white p-3"
              >
                <p className="text-sm font-medium text-[#2a2118]">
                  {baseRate.referenceClass}
                </p>
                <p className="mt-0.5 text-sm text-[#5a4630]">
                  {baseRate.baseRate}
                </p>
                {baseRate.implication && (
                  <p className="mt-1 text-xs text-[#8a7960]">
                    {baseRate.implication}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Section>
      )}

      {output.secondOrderConsequences.length > 0 && (
        <Section title="Second-order consequences" icon={Scale}>
          <BulletList items={output.secondOrderConsequences} />
        </Section>
      )}

      {((output.preMortem?.length ?? 0) > 0 ||
        (output.inversion?.length ?? 0) > 0) && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(output.preMortem?.length ?? 0) > 0 && (
            <Section title="Pre-mortem" icon={AlertTriangle}>
              <BulletList items={output.preMortem ?? []} />
            </Section>
          )}
          {(output.inversion?.length ?? 0) > 0 && (
            <Section title="Inversion" icon={ShieldAlert}>
              <BulletList items={output.inversion ?? []} />
            </Section>
          )}
        </div>
      )}

      {output.biases.length > 0 && (
        <Section title="Biases and mitigations" icon={ShieldAlert}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="text-left text-[#8a7960]">
                  <th className="py-1.5 pr-3 font-semibold">Bias</th>
                  <th className="px-2 py-1.5 font-semibold">Mitigation</th>
                </tr>
              </thead>
              <tbody>
                {output.biases.map((bias, index) => (
                  <tr
                    key={`${bias.bias}-${index}`}
                    className="border-t border-[#f1e8d8] align-top"
                  >
                    <td className="py-2 pr-3 font-medium text-[#2a2118]">
                      {bias.bias}
                    </td>
                    <td className="px-2 py-2 text-[#5a4630]">
                      {bias.mitigation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {output.journalPrompts.length > 0 && (
        <Section title="Journal prompts" icon={ListChecks}>
          <div className="flex flex-wrap gap-1.5">
            {output.journalPrompts.map((prompt, index) => (
              <span
                key={`${prompt}-${index}`}
                className="rounded-full bg-amber-100/70 px-2.5 py-1 text-xs text-[#5a4630]"
              >
                {prompt}
              </span>
            ))}
          </div>
        </Section>
      )}

      <Section
        title="Decision Brief"
        icon={FileText}
        hint="A shareable one-pager with the matrix, recommendation, and kill criteria."
      >
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copyBrief}
            className="flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-3 py-1.5 text-xs font-medium text-[#5a4630] transition-colors hover:bg-amber-50"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy brief"}
          </button>
          <button
            type="button"
            onClick={downloadBrief}
            className="flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-3 py-1.5 text-xs font-medium text-[#5a4630] transition-colors hover:bg-amber-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download .md
          </button>
        </div>
        <details className="rounded-lg bg-[#fbf7ef] p-3">
          <summary className="cursor-pointer text-xs font-semibold text-[#5a4630]">
            Preview brief
          </summary>
          <div className="mt-2 max-h-72 overflow-auto">
            <RenderView format="markdown" content={brief} />
          </div>
        </details>
      </Section>
    </div>
  );
}

export default BTMentalModelOutputView;
