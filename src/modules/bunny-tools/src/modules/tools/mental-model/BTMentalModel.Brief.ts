// BTMentalModel.Brief.ts — pure Decision Brief (ADR-style) markdown builder.
//
// Client/server safe: no Dexie, server imports, or React. The output view uses
// it for Copy/Download, and it doubles as a shareable one-pager.

import type {
  BTDecisionCriterion,
  BTMentalModelInput,
  BTMentalModelOutput,
} from "./BTMentalModel.Prompt";
import {
  btClampScore,
  btNormalizeCriterionLabel,
  btRankOptions,
  btWeightedPercent,
} from "./BTMentalModel.Score";

function mdCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return String(value).replace(/\r?\n/g, " ").replace(/\|/g, "\\|").trim();
}

function bullets(items: Array<string | undefined> | undefined): string[] {
  const cleaned = (items ?? [])
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => item.length > 0);
  return cleaned.length > 0 ? cleaned.map((item) => `- ${item}`) : ["_None._"];
}

function splitLines(value: string | undefined): string[] {
  return (value ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/** Build a compact decision brief from the analysis and its weights. */
export function btMentalModelToBrief(
  input: Partial<BTMentalModelInput> | null | undefined,
  output: BTMentalModelOutput,
  criteria: BTDecisionCriterion[],
): string {
  const lines: string[] = [];
  const title = input?.decision?.trim() || "Decision Brief";

  lines.push(`# Decision Brief: ${title}`, "");

  const meta: string[] = [];
  if (input?.decisionType) {
    meta.push(
      `**Decision type:** ${
        input.decisionType === "one-way" ? "One-way door" : "Two-way door"
      }`,
    );
  }
  if (input?.stakes) meta.push(`**Stakes:** ${input.stakes}`);
  if (input?.reversibility) {
    meta.push(`**Reversibility:** ${input.reversibility}`);
  }
  if (input?.timeHorizon) meta.push(`**Time horizon:** ${input.timeHorizon}`);
  if (input?.decisionBy) meta.push(`**Decision by:** ${input.decisionBy}`);
  const confidence = output.confidence ?? input?.confidence;
  if (typeof confidence === "number" && confidence > 0) {
    meta.push(`**Confidence:** ${Math.round(confidence)}%`);
  }
  if (meta.length > 0) lines.push(meta.join("  \n"), "");

  if (input?.values?.trim()) {
    lines.push("## Values / goals", "", input.values.trim(), "");
  }
  if (input?.stakeholders?.trim()) {
    lines.push("## Stakeholders", "", input.stakeholders.trim(), "");
  }
  if (input?.context?.trim()) {
    lines.push("## Context", "", input.context.trim(), "");
  }
  if (input?.options?.trim()) {
    lines.push("## Options considered", "", input.options.trim(), "");
  }

  if (criteria.length > 0) {
    lines.push("## Criteria and weights", "", "| Criterion | Weight |", "| --- | --- |");
    for (const criterion of criteria) {
      lines.push(`| ${mdCell(criterion.label)} | ${mdCell(criterion.weight)}/5 |`);
    }
    lines.push("");
  }

  if (output.options.length > 0) {
    lines.push("## Weighted analysis", "");
    const header = [
      "#",
      "Option",
      ...criteria.map((criterion) => criterion.label),
      "Weighted",
      "Rank",
    ];
    lines.push(`| ${header.map(mdCell).join(" | ")} |`);
    lines.push(`| ${header.map(() => "---").join(" | ")} |`);

    const ranked = btRankOptions(criteria, output.options);
    const rankByIndex = new Map(ranked.map((item) => [item.index, item]));

    output.options.forEach((option, index) => {
      const scoreByLabel = new Map(
        (option.criterionScores ?? []).map((entry) => [
          btNormalizeCriterionLabel(entry.criterion),
          btClampScore(entry.score),
        ]),
      );
      const cells = criteria.map((criterion, criterionIndex) => {
        const byLabel = scoreByLabel.get(
          btNormalizeCriterionLabel(criterion.label),
        );
        const fallback = (option.criterionScores ?? [])[criterionIndex]?.score;
        const score = byLabel ?? fallback;
        return typeof score === "number" ? `${btClampScore(score)}/10` : "—";
      });
      const rankedOption = rankByIndex.get(index);
      const percent = btWeightedPercent(rankedOption?.weighted ?? null);
      lines.push(
        `| ${[
          index + 1,
          option.option,
          ...cells,
          percent === null ? "—" : `${percent}/100`,
          rankedOption?.rank ? `#${rankedOption.rank}` : "—",
        ]
          .map(mdCell)
          .join(" | ")} |`,
      );
    });
    lines.push("");
  }

  lines.push("## Recommendation", "");
  if (output.recommendedOption?.trim()) {
    lines.push(`**Recommended option:** ${output.recommendedOption.trim()}`, "");
  }
  if (output.recommendation?.trim()) {
    lines.push(output.recommendation.trim(), "");
  }
  if (output.conditions && output.conditions.length > 0) {
    lines.push("### Conditions", "", ...bullets(output.conditions), "");
  }
  if (output.whatWouldChangeIt && output.whatWouldChangeIt.length > 0) {
    lines.push(
      "### What would change this recommendation",
      "",
      ...bullets(output.whatWouldChangeIt),
      "",
    );
  }

  const killCriteria =
    output.killCriteria && output.killCriteria.length > 0
      ? output.killCriteria
      : splitLines(input?.killCriteria);
  if (killCriteria.length > 0) {
    lines.push("### Kill criteria", "", ...bullets(killCriteria), "");
  }

  if (output.assumptions.length > 0) {
    lines.push("## Assumptions to test", "");
    for (const assumption of output.assumptions) {
      lines.push(
        `- **${mdCell(assumption.assumption)}** — test: ${mdCell(
          assumption.test,
        )}`,
      );
    }
    lines.push("");
  }

  if (output.baseRates && output.baseRates.length > 0) {
    lines.push("## Base rates", "");
    for (const baseRate of output.baseRates) {
      lines.push(
        `- **${mdCell(baseRate.referenceClass)}**: ${mdCell(
          baseRate.baseRate,
        )} — ${mdCell(baseRate.implication)}`,
      );
    }
    lines.push("");
  }

  if (output.secondOrderConsequences.length > 0) {
    lines.push(
      "## Second-order consequences",
      "",
      ...bullets(output.secondOrderConsequences),
      "",
    );
  }
  if (output.preMortem && output.preMortem.length > 0) {
    lines.push("## Pre-mortem", "", ...bullets(output.preMortem), "");
  }
  if (output.inversion && output.inversion.length > 0) {
    lines.push("## Inversion", "", ...bullets(output.inversion), "");
  }

  if (output.biases.length > 0) {
    lines.push("## Biases and mitigations", "", "| Bias | Mitigation |", "| --- | --- |");
    for (const bias of output.biases) {
      lines.push(`| ${mdCell(bias.bias)} | ${mdCell(bias.mitigation)} |`);
    }
    lines.push("");
  }

  if (output.journalPrompts.length > 0) {
    lines.push("## Journal prompts", "", ...bullets(output.journalPrompts), "");
  }

  if (output.suggestedReviewDate?.trim()) {
    lines.push("## Suggested review", "", output.suggestedReviewDate.trim(), "");
  }

  return `${lines.join("\n").trim()}\n`;
}
