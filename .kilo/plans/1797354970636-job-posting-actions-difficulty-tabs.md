# Job Posting: bubble actions, readmode article handoff, difficulty tabs

## Scope
Changes confined to `src/modules/bunny-tools/src/modules/tools/job-posting/*`, `.../tools/article/BTArticle.Component.tsx`, and an optional action hook in `.../shared/BTStructuredView.tsx`.

## 1. Bubble actions (Topics to review + Must-haves)

- In `BTJobPosting.Prompt.ts`, tag sections that need actions (e.g. a `BTJobPostingSectionMeta` map keyed by title, or match `title === "Topics to review" || title === "Must-haves"` in the output view).
- Extend `BTSectionList` (`shared/BTStructuredView.tsx`) with an optional prop `bubbleActions?: (section: BTOutputSection, item: string) => ReactNode`. When provided, render each bubble chip as `inline-flex` with the label plus the returned action buttons (small icon buttons, `title`/`aria-label` set). Existing callers are unaffected.
- In `BTJobPostingOutputView`, pass `bubbleActions` for `Topics to review` and `Must-haves`; both get the same two buttons per bubble item:
  - **Search**: icon button (`Search`) calling `window.open(btGoogleSearchUrl(item), "_blank", "noopener,noreferrer")` (helper already in `btFunctions.ts`).
  - **Generate article**: icon button (`FileText`/`Sparkles`) that writes a payload to `localStorage` and opens the article tool in a new tab:
    - Storage key constant e.g. `bt_article_readmode_v1` (shared by job-posting writer and article reader; put in `BTArticle.Prompt.ts` or a small shared constant in `job-posting`/`article` module).
    - Payload = partial `BTArticleInput`:
      - Topics to review: `{ topic: item }`.
      - Must-haves (preset "How to and Steps"): `{ topic: "How to and Steps: " + item, angle: "How to and Steps: explain how to <item> with clear, numbered step-by-step instructions." }` (exact wording may be tweaked; prefix + angle both set).
    - Open `btGetTool("article")!.route + "?readmode=true"` via `window.open(..., "_blank", "noopener,noreferrer")`.
    - Wrap `localStorage` access in try/catch; on failure surface a small inline error/disable without crashing.

## 2. Article readmode handoff

In `BTArticle.Component.tsx`:
- Add a one-shot mount effect that checks `window.location.search` for `readmode=true`. If absent, do nothing.
- If present: read + parse the storage key, remove the storage item immediately (prevents double-run in StrictMode and stale reuse), merge into `EMPTY` with validation/clamping (topic string required; valid tone/lengthPreset; targetWords within `min`/`max`; `keywords`/`notes` strings). If missing/invalid, skip auto-run and still strip the param.
- If payload is valid: `setInput(merged)` and auto-invoke the article run with the merged input (allow `run` to accept an input argument; preserve existing manual run behavior). Guard with a ref so it runs once.
- After the auto-build settles (success or error), remove the `readmode` query param via `window.history.replaceState` while preserving pathname/other params. Show the normal error banner on failure; user can retry manually.
- No changes needed to `BTArticle.Server.ts`.

## 3. Interview questions: Easy / Intermediate / Hard tabs

- Data model (`BTJobPosting.Prompt.ts`): store questions per difficulty instead of a single set, e.g. `interviewQuestions?: Partial<Record<BTJobPostingDifficulty, BTJobPostingInterviewQuestion[]>>` (or map of `{difficulty, questions}` sets). Keep a normalizer that converts legacy runs (`{ difficulty, questions }`) into the new map so saved runs still render. Saved-run rendering goes through `BTSavedOutputView` → `BTJobPostingOutputView` (no generate handler → read-only tabs).
- `BTJobPosting.Component.tsx`:
  - `generateQuestions(difficulty)` merges the returned set into the map for that difficulty, preserving other difficulties. Track `questionsRunningDifficulty` (or `generatingDifficulty`) plus `questionsError`.
  - Remove the difficulty-picker modal flow (`BTJobPostingInterviewQuestionsModal`) since tabs now pick the level; delete the modal file if unused, and remove modal state.
  - Pass `onGenerateQuestions(difficulty)`, `generatingDifficulty`, `questionsError` to `BTJobPostingOutputView`.
- `BTJobPosting.Output.tsx`:
  - Replace the single "Generate interview questions" CTA with an always-visible "Interview questions" section containing tabs Easy / Intermediate / Hard (`role="tablist"` / `role="tab"`, `aria-selected`). Default active tab: first generated difficulty, else `intermediate`.
  - Tab shows count/badge when questions exist. Active tab lists its questions (existing `InterviewQuestionItem`) or an empty placeholder with a "Generate <level> questions" button. When generated, show "Regenerate <level>" (or per-tab generate button). Disable only the active tab's button while `generatingDifficulty === active`. Display `questionsError` near the section.
  - Switching tabs does not discard existing sets.

## Validation
- `npm run lint` (and `npx tsc --noEmit` if used in this repo) from repo root.
- Manual: run job-posting tool, click Search and Generate article on a Topics to review chip and a Must-haves chip; verify new tab opens `/modules/bunny-tools/article?readmode=true`, prefills, auto-builds, then strips `readmode` and clears localStorage; reloading that tab does not rebuild.
- Manual: generate Easy, then Intermediate, then Hard; verify all three tabs retain their questions, switching works, and a legacy saved run with single-shape questions still renders.
