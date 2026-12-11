# Mental Model → Decision Workspace

## Goal

Turn the one-shot "decision essay" tool into a decision workspace:

1. **Richer intake** — decision type, stakes, reversibility, time horizon, confidence, values, stakeholders, weighted criteria, kill criteria.
2. **Actionable analysis** — weighted option matrix with live re-weighting, base rates, pre-mortem/inversion, a recommendation with conditions and kill criteria.
3. **Red-team chat** — challenge the recommendation with streaming follow-up (reuses the Architecture chat).
4. **Decision Brief** — exportable ADR-style one-pager.
5. **Decision journal** — explicitly persisted decisions with review dates and outcome tracking.

Everything stays local-first and follows the existing `BT*` conventions. No auto-save: writing a journal row is an explicit user action.

## Current state (evidence)

- Inputs: `decision`, `context`, `options`, `constraints` (`BTMentalModel.Prompt.ts:3-8`); `constraints` is a single-line input (`BTMentalModel.Component.tsx:99-105`).
- Output: flat object schema (`BTMentalModel.Prompt.ts:27-35`); `options[].score` is a free-text `string` (`:24`).
- One structured call (`BTMentalModel.Server.ts:94-101`); no chat, no journal.
- Rendering uses generic `BTOutputView` with `contentType="markdown"` (`Component.tsx:116`). There is no `BTMentalModel.Output.tsx`.
- Saved runs dispatch by `toolId` in `BTSavedOutputView.tsx`; mental-model currently falls through to the generic markdown fallback.

## Key decisions

- **Computed, not authored, scores.** Input criteria carry integer weights (1–5). The model returns a 0–10 score per option per criterion. The client computes `weightedScore = Σ(score·weight) / Σ(weight)` (0–10, displayed ×10 as 0–100), ranks options, and re-ranks instantly when weights change.
- **Weights live in input, not output.** The output view receives criteria/weights as a prop and keeps local slider state for display. Live weight tweaks are display-only (not persisted) unless the user re-runs; saved runs keep the original weights. Document this in the UI.
- **Backward compatibility.** New output fields are optional; old saved runs (with `options[].score: string`) still render. The new output view tolerates missing `criterionScores` by showing the legacy `score`.
- **Chat reuses the existing route.** `POST /api/bunny-tools/chat/stream` already serves Architecture (`src/app/api/bunny-tools/chat/stream/route.ts`). No new API route.
- **Journal lives in `BunnyToolsDataDB`** (user data, next to `savedRuns`), as a **new Dexie table + version 2 migration**. A single repository in `modules/library/` owns writes, preserving the "explicit save only" boundary.
- **Journal is embedded** in the Mental Model page via `BTToolLayout` `children` (same slot Architecture uses for chat). No new route/nav entry.
- **No clarify-first wizard** in v1; the red-team chat covers "what am I missing?".

## Phase 1 — Analysis core

### 1.1 Types and limits

`src/modules/bunny-tools/src/btFunctions.ts`
- Extend `BT_LIMITS` with `decisionCriteria: 12`, `decisionOptions: 8`.

`src/modules/bunny-tools/src/modules/tools/mental-model/BTMentalModel.Prompt.ts`
- Inputs:
  ```ts
  export type BTDecisionType = "one-way" | "two-way";
  export interface BTDecisionCriterion { id: string; label: string; weight: number; }
  export interface BTMentalModelInput {
    decision: string;
    decisionType: BTDecisionType;
    stakes: "low" | "medium" | "high" | "";
    reversibility: "easy" | "costly" | "irreversible" | "";
    timeHorizon: string;
    decisionBy: string;        // ISO date or free text
    confidence: number;        // 0–100, user-estimated
    values: string;            // goals / what matters
    stakeholders: string;
    context: string;
    options: string;
    constraints: string;
    criteria: BTDecisionCriterion[];
    killCriteria: string;      // "what would change my mind"
  }
  ```
- Output (all new fields optional for legacy safety):
  ```ts
  export interface BTMentalModelCriterionScore { criterion: string; score: number; rationale?: string; }
  export interface BTMentalModelOption {
    option: string;
    description?: string;
    criterionScores?: BTMentalModelCriterionScore[];
    pros: string[];
    cons: string[];
    score?: string; // legacy free-text score
  }
  export interface BTMentalModelBaseRate { referenceClass: string; baseRate: string; implication: string; }
  export interface BTMentalModelOutput {
    firstPrinciples: string[];
    assumptions: { assumption: string; test: string }[];
    baseRates?: BTMentalModelBaseRate[];
    secondOrderConsequences: string[];
    preMortem?: string[];
    inversion?: string[];
    biases: { bias: string; mitigation: string }[];
    options: BTMentalModelOption[];
    recommendation: string;
    recommendedOption?: string;
    conditions?: string[];
    whatWouldChangeIt?: string[];
    killCriteria?: string[];
    confidence?: number;
    suggestedReviewDate?: string;
    journalPrompts: string[];
  }
  ```
- `DEFAULT_DECISION_CRITERIA` (id `impact`, `feasibility`, `cost`, `risk`, `reversibility`, `values-fit`; weight 3).
- Add `BT_MENTAL_MODEL_CHAT_SYSTEM` (red-team persona: argue against, surface blind spots, stay consistent with the analysis, name what would change the recommendation).
- Update `BT_MENTAL_MODEL_SYSTEM` and `BT_MENTAL_MODEL_TEMPLATE` to reference the new inputs (template token `{{decision}}` only; structured blocks are appended server-side).

### 1.2 Pure scoring helper

New `BTMentalModel.Score.ts` (client-safe, no Dexie/server/React):
- `btNormalizeCriterionLabel(label)` (trim/lowercase).
- `btScoreOption(criteria, option)` → `{ weighted: number | null; matched: number }` using normalized-label matching with index fallback; clamps scores to 0–10 and weights to 1–5.
- `btRankOptions(criteria, options)` → `Array<{ option; weighted; rank }>` sorted desc; `null` scores sort last.
- `btDefaultCriteria()` → fresh copies for state.

### 1.3 Server

`BTMentalModel.Server.ts`
- New JSON schema: option `criterionScores` items `{ criterion, score, rationale }`; add `baseRates`, `preMortem`, `inversion`, `recommendedOption`, `conditions`, `whatWouldChangeIt`, `killCriteria`, `confidence`, `suggestedReviewDate`.
- Build prompt with `btBuildPrompt({ input: { decision, context, constraints }, extraBlock })`; put criteria (label + weight), options, decision type, stakes, reversibility, horizon, values, stakeholders, and user kill criteria in `extraBlock` (follow `BTArchitecture.Server.ts:100-122`). Do not pass arrays/objects through `btFormatInputBlock`.
- Normalize: clamp scores 0–10; coerce missing arrays to `[]`; keep legacy `score` passthrough.
- Keep `maxToken: 8000` (criteria × options is token-heavy).

### 1.4 Custom output renderer

New `BTMentalModel.Output.tsx` (`"use client"`), props `{ output: BTMentalModelOutput; criteria?: BTDecisionCriterion[] }`:
- Recommendation banner: recommended option, confidence, conditions, "what would change it".
- **Decision matrix**: rows = options, columns = criteria (+ weighted total + rank). Weight sliders (1–5) seeded from `criteria`; recompute/rank via `BTMentalModel.Score.ts`. Legacy `score` shown when no `criterionScores`.
- Assumption → test cards; bias → mitigation table; base rates; second-order consequences; pre-mortem; inversion.
- "Decision Brief" section: Copy + Download using a pure `btMentalModelToBrief(input, output)` helper (markdown: context, options, weighted table, recommendation, kill criteria, review date). Use `btCopyText` / `btDownloadText` from `btFunctions.export.ts`.
- Register the markdown adapter once via `registerBuiltinAdapters()` (pattern: `BTBrainStorm.Output.tsx:7-16`).

### 1.5 Component

`BTMentalModel.Component.tsx`
- Replace inputs with: decision (required), decision type select, stakes select, reversibility select, time horizon, decision-by, confidence number 0–100, values, stakeholders, context, options, constraints, **criteria editor** (add/remove, label, weight 1–5, cap `BT_LIMITS.decisionCriteria`), kill criteria.
- `EMPTY` uses `btDefaultCriteria()`; `KNOWN_VALUES` keeps only template tokens (`decision`).
- Run with the new `btRunMentalModel`; render `BTMentalModelOutputView` (pass `criteria={input.criteria}`); save bar unchanged (`contentType="markdown"`), title from `input.decision`.
- Reserve `BTToolLayout` `children` for Phase 2 chat and Phase 3 journal.

### 1.6 Saved-run rendering + metadata

`shared/BTSavedOutputView.tsx`
- Add lazy import of `BTMentalModelOutputView`.
- Add `case "mental-model": if (btHasArray(record, "options")) return <BTMentalModelOutputView output={...} criteria={deriveCriteriaFromSavedRun(run)} />;`
- Derive criteria from `run.input.criteria` (cast/guard); fall back to labels found in `output.options[].criterionScores` with weight 3.

`catalog/BTCatalog.tools.ts`
- Update the mental-model description to mention weighted matrix, red-team, and decision brief (keep `id`, `route`, `savedContentType`).

## Phase 2 — Red-team chat

`BTMentalModel.Component.tsx`
- Add an ephemeral streaming chat section (mirror `BTArchitecture.Component.tsx:186-268`): `AbortController`, read `/api/bunny-tools/chat/stream`, append deltas.
- System prompt `BT_MENTAL_MODEL_CHAT_SYSTEM` + `btStructuredToMarkdown(output)` (and a short decision/context summary).
- Quick-action chips: "Argue against the recommendation", "What am I not seeing?", "Stress-test the assumptions", "Pre-mortem this".
- Place the section in `BTToolLayout` `children`; do not persist chat.

## Phase 3 — Decision journal

### 3.1 Persistence

`types/BTTypes.ts`
- `BTDecisionStatus = "open" | "decided" | "reviewed"`.
- `BTDecisionRecord extends BTEntity` with `toolId: "mental-model"`, `title`, `status`, `decisionDate`, `reviewAt` (ISO), `chosenOption?`, `confidence?`, `input: Record<string, unknown>`, `output: Record<string, unknown>`, `outcome?`, `wasRight?: "yes" | "no" | "partly" | "too-early"`, `notes?`.
- Keep `input`/`output` as records to avoid importing tool types into `BTTypes.ts`.

`BTDataMigration.ts`
- Add `db.version(2).stores({ decisions: "id, toolId, status, reviewAt, createdAt, updatedAt" })`. Update the "exactly one table" header comment.

`BTDataDatabase.ts`
- Add `decisions` table and `decisionsRepo: BTRepository<BTDecisionRecord>` (import type).

`modules/library/BTDecision.Repository.ts`
- `btCreateDecision`, `btListDecisions` (newest first), `btGetDecision`, `btUpdateDecision`, `btSetDecisionOutcome`, `btDeleteDecision`.
- Only this repo writes `decisions`; note it in the module header and README.

### 3.2 Journal UI

New `BTDecisionJournal.tsx` (`"use client"`, in the mental-model folder):
- Props `{ input, output, onOpen }`.
- `useLiveQuery(() => btListDecisions())`.
- "Add current analysis to journal" (disabled until output exists) → `btCreateDecision` with input/output snapshots, status `open`, review date from a date input.
- List rows: title, status, review date; **Review due** badge when `status !== "reviewed" && reviewAt <= today`.
- Actions: Open (`onOpen(record)` restores input + output into the workspace), Mark decided (choose option), Record outcome (`wasRight`, `outcome`, `notes`), Delete (`window.confirm`).

`BTMentalModel.Component.tsx`
- Render `<BTDecisionJournal input={input} output={output} onOpen={...} />` in `BTToolLayout` `children`, below chat.
- `onOpen` sets `input` and `output` state (best-effort cast to the tool types).

## Validation

- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`
- Manual:
  - Run analysis; verify per-option criterion scores, weighted totals, and ranking.
  - Drag/change weights → ranking updates without a re-run.
  - Copy/download Decision Brief contains the matrix and recommendation.
  - Save to Library; open the saved run → custom matrix renders (not the generic markdown dump).
  - Red-team chat streams and aborts cleanly.
  - Add to journal; reload the page → record persists; open restores the analysis; record an outcome and confirm status becomes `reviewed`; verify the review-due badge.
  - Confirm an older saved mental-model run (legacy `score` string) still renders.

## Risks / mitigations

- **Breaking existing saved runs** → optional new fields + legacy `score` fallback + `btHasArray` guard.
- **Dexie migration** → new `version(2)` only; Dexie upgrades in place; never edit `version(1)`.
- **Prompt/token size** → cap criteria at 12 and options at 8; numeric scores keep output compact; `maxToken` 8000.
- **Criterion label mismatch** between prompt and model response → normalized-label match with index fallback; missing scores rank last.
- **Write-boundary drift** → only `BTDecision.Repository.ts` touches `decisions`; update README.
- **Weight sliders imply persistence** → label them as display-only; re-run or save to keep tweaks.

## Out of scope (v1)

- Clarify-first wizard / multi-step intake.
- Cross-run comparison view.
- Review reminders/notifications (in-app due badge only).
- Cloud sync or sharing.
- Multi-user.

## Docs to update (implementation agent)

- `src/modules/bunny-tools/README.md`: databases table (`decisions`), "What is implemented" entries for the matrix/brief/chat/journal, and the write-boundary note.
