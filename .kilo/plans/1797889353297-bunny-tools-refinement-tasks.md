# Bunny Tools refinement tasks

Source: `src/modules/bunny-tools/docs/pm/refinement.md`

## Goal

Implement the nine refinement requests in `bunny-tools` without introducing a
new Dexie schema version. All new fields are optional additions inside existing
saved output blobs or route/session state, so existing saved runs remain valid.

## Decisions and assumptions

- **New session** means clearing and remounting the current tool page (input,
  output, local versions, selected saved run, and current agent/skill/variable
  selections). Global AI settings, voice settings, and saved Library data are
  untouched.
- **Roadmap habit content** is stored on the roadmap output as
  `habitExplanations[]`. Generating one auto-saves the roadmap to Library if it
  is not saved yet, or updates the existing saved run if it already is. The new
  `RoadMapContent` page lists habit explanations flattened from saved roadmap
  runs.
- **Job Posting title** is an AI-proposed `proposedTitle` on the output. The
  posting URL stays in the saved run input (`input.url`); the saved-output
  renderer reads it from `run.input.url`.
- **Prompt Studio** compares the baseline initial prompt, refined versions, and
  optional custom variants against one test input using a new server action.
  Studio results are ephemeral (not written to Library).
- Existing saved runs with missing fields render with defaults; no migration is
  required. Do not add cross-module imports from `bunny-dev` or `bunny-studio`.

## Implementation tasks

### 1. Shared: readable Markdown export

Files:
- `src/modules/bunny-tools/src/btFunctions.export.ts`
- `src/modules/bunny-tools/src/modules/shared/BTToolLayout.tsx`
- `src/modules/bunny-tools/src/modules/shared/BTSavedOutputsModal.tsx`
- `src/modules/bunny-tools/src/modules/library/BTLibrary.Component.tsx`

Steps:
1. Rewrite `btStructuredToMarkdown` to recursively format nested objects and
   arrays as readable Markdown instead of `JSON.stringify`.
   - Top-level keys remain `## Title Case` headings.
   - Arrays of objects become bullet items with a meaningful label
     (`title`, `name`, `label`, `idea`, `keyword`, `requirement`, `experiment`,
     `question`, or the first non-empty string field), followed by nested
     `key: value` sub-bullets at increasing indentation.
   - Nested objects become nested bullet lists; arrays inside objects become
     nested lists; primitives stay inline; empty arrays render `_None._`.
   - Never emit raw JSON for ordinary nested objects in Markdown export.
2. Keep `btOutputToText` behavior: strings unchanged, `json` pretty-printed,
   structured Markdown via the improved formatter.
3. Replace the ad-hoc saved-run export serialization in `BTToolLayout`
   (`exportSaved`), `BTSavedOutputsModal` (`exportRun`), and
   `BTLibrary.Component` (`exportRun`) with
   `btOutputToText(run.output, run.contentType)` so downloading a saved
   `markdown` run no longer emits JSON objects.
4. Verify `BTSaveBar` already uses `btOutputToText`; do not duplicate logic in
   tool components.

### 2. Shared: “New {feature name}” session action

Files:
- New: `src/modules/bunny-tools/src/modules/shared/BTNewSession.Context.tsx`
- `src/modules/bunny-tools/src/modules/shell/BTShell.tsx`
- `src/modules/bunny-tools/src/modules/shared/BTToolContext.Hooks.ts`
- `src/modules/bunny-tools/src/modules/shared/BTToolContextBar.tsx`

Steps:
1. Add a small client context with `{ sessionKey: number; startNewSession: () => void }`
   and a `useBTNewSession()` hook that returns `null` outside the provider.
2. In `BTShell`, hold the session counter and expose it through the provider.
   Wrap the rendered page children inside `<main>` in a keyed container
   (`key={sessionKey}`) so incrementing the counter remounts the active tool
   page and clears all tool-local state.
3. In `useBTToolContext`, include `shortName` in the accepted tool shape and
   return `toolName: tool.shortName` in the state. All existing callers pass the
   full `BTToolMeta`, so no caller changes should be needed.
4. In `BTToolContextBar`, render a “New {toolName}” button (e.g. `Plus` icon)
   at the end of the shared context row, next to the existing Agent/Variables/
   Skills/Saved controls. On click, call `startNewSession()`. Keep the button
   hidden when the context is unavailable (e.g. outside the shell).
5. Confirm that clicking it on a tool page resets the input/output panes and
   any selected saved run, while global settings and Library rows remain.

### 3. Shared: move Copy / Download / Update Library to the Output header

Files:
- `src/modules/bunny-tools/src/modules/shared/BTToolLayout.tsx`
- `src/modules/bunny-tools/src/modules/shared/BTSaveBar.tsx`

Steps:
1. In `BTToolLayout`, move the `saveBar` node from below the output content into
   the Output card header row, alongside the “Output” label (and the existing
   saved-run badge when applicable). Only render it for the live result, not
   when a saved run is selected.
2. Make the header wrap cleanly on narrow screens.
3. Adjust `BTSaveBar` root styling so it fits in the header: remove the
   top-border/padding treatment (or add an inline/header variant) and keep the
   button group, saved timestamp, and error text compact.
4. Leave the saved-output banner and its Export/Delete/Back-to-current actions
   unchanged.

### 4. Job Posting: saved posting content, URL, proposed title, and reload

Files:
- `src/modules/bunny-tools/src/modules/tools/job-posting/BTJobPosting.Prompt.ts`
- `src/modules/bunny-tools/src/modules/tools/job-posting/BTJobPosting.Server.ts`
- `src/modules/bunny-tools/src/modules/tools/job-posting/BTJobPosting.Component.tsx`
- `src/modules/bunny-tools/src/modules/tools/job-posting/BTJobPosting.Output.tsx`
- `src/modules/bunny-tools/src/modules/shared/BTToolLayout.tsx`
- `src/modules/bunny-tools/src/modules/shared/BTSavedOutputView.tsx`

Steps:
1. **Proposed title**
   - Add `proposedTitle: string` to `BTJobPostingOutput` and the analysis
     shape. Update `BT_JOB_POSTING_SYSTEM`/`BT_JOB_POSTING_TEMPLATE` to request a
     concise proposed title for the review (role title plus company/location
     when available).
   - Add `proposedTitle` to `JOB_POSTING_SCHEMA` and normalize it with `.trim()`
     in `BTJobPosting.Server.ts`.
   - Use `output.proposedTitle` as the `BTSaveBar` title with a safe fallback
     (first non-empty posting line, then `Job posting review`). Display the
     proposed title at the top of `BTJobPostingOutputView` when present.
2. **Posting content and URL persistence**
   - Confirm the saved run input always carries `posting`, `background`,
     `sourceMode`, and `url`. Preserve `url` when switching source modes and add
     an optional URL field/keep the URL visible so pasted/uploaded postings can
     still attach a source link.
   - Keep the URL in `input.url`; do not duplicate it into the output.
3. **Open original posting in a new tab**
   - Add an optional `sourceUrl` prop to `BTJobPostingOutputView` and render a
     valid `http(s)` link labelled “Open original posting” with
     `target="_blank" rel="noopener noreferrer"`.
   - Pass `input.url` from the live component. In `BTSavedOutputView`, pass
     `run.input.url` for the `job-posting` branch.
4. **Load saved posting into the form**
   - Add an optional `onSavedRunSelected?: (run: BTSavedRun) => void` prop to
     `BTToolLayout`. Call it when `selectedRun` changes to a non-null run, using
     a stable callback ref and depending on `selectedRun?.id` so inline props do
     not cause repeated updates.
   - In `BTJobPostingComponent`, pass a stable callback that reads
     `run.input.posting`, `background`, `sourceMode`, and `url` and hydrates the
     input state. If a legacy run lacks `posting`, leave the current input
     fields unchanged rather than blanking them.
   - The saved run already renders in the Output pane; do not overwrite the live
     output state unless needed for a clean Back-to-current experience.

### 5. Roadmap: iframe search modal, habit content persistence, and RoadMapContent

Files:
- New: `src/modules/bunny-tools/src/modules/shared/BTGoogleSearchModal.tsx`
- `src/modules/bunny-tools/src/modules/tools/roadmap/BTRoadMap.Prompt.ts`
- `src/modules/bunny-tools/src/modules/tools/roadmap/BTRoadMap.Component.tsx`
- `src/modules/bunny-tools/src/modules/tools/roadmap/BTRoadMap.Output.tsx`
- New: `src/modules/bunny-tools/src/modules/tools/roadmap/BTRoadMapContent.Component.tsx`
- New: `src/app/modules/bunny-tools/roadmap-content/page.tsx`
- `src/modules/bunny-tools/src/modules/shell/BTShell.config.ts`

Steps:
1. **Search modal**
   - Build a reusable `BTGoogleSearchModal` from the existing Doctor search
     modal pattern: query state, iframe using `btGoogleEmbedSearchUrl`, loading
     indicator until `onLoad`, “Open in new tab” using `btGoogleSearchUrl`,
     Escape/backdrop close, and a note that Google may refuse embedding.
   - Replace `openSearch(...)` calls in `BTRoadMapOutputView` (skills and
     resources) with local `searchQuery` state opening this modal instead of
     `window.open`.
2. **Habit explanation data**
   - Add `BTRoadMapHabitExplanation { habit: string; content: string; generatedAt: string }`
     and optional `habitExplanations?: BTRoadMapHabitExplanation[]` to
     `BTRoadMapOutput`. Add a small normalizer/upsert helper so legacy outputs
     without explanations are safe and regenerating replaces the same habit
     entry instead of duplicating it.
3. **Persistence and auto-update Library**
   - Add `savedRunId` state in `BTRoadMapComponent`, reset it when a new roadmap
     is generated, and pass it to `BTSaveBar` with `onSaved`.
   - Add a handler passed to `BTRoadMapOutputView` (`onHabitGenerated(habit,
     content)`): compute the next output with the new explanation, set state,
     then persist. If `savedRunId` exists, call `btUpdateSavedRun` with the new
     output/input/title; otherwise call `btSaveRun` using the current roadmap
     input/context and store the returned id. Surface save errors without
     discarding the in-memory explanation.
4. **Habit UI**
   - In `BTRoadMapOutputView`, derive the explanation for each habit. Show a
     counter near the Habits heading (e.g. `Explained 2/5`).
   - Change the per-habit icon when an explanation exists (e.g. `CheckCircle2`
     in green) instead of `BookOpen`; clicking an already-generated habit opens
     the stored explanation immediately without calling AI, preventing repeated
     generation.
   - For ungenerated habits in live mode, keep the generation button, show
     loading/error in the modal, call `btExpandHabit` then `onHabitGenerated`.
     In saved read-only views, allow viewing existing explanations but hide or
     disable generation when no callback is available.
   - Optionally offer an explicit “Regenerate” action in the modal; never make
     the normal habit click regenerate.
5. **RoadMapContent page and sidebar**
   - Flatten `output.habitExplanations` from saved runs where
     `toolId === "roadmap"` using `useLiveQuery`. Render a single list with each
     habit, source roadmap title/idea, generated timestamp, content preview, and
     a modal with full Markdown (`RenderView`). Include search and empty state.
   - Add `/modules/bunny-tools/roadmap-content` page rendering the component.
   - Add a `RoadMapContent` nav item under Planning in `BTShell.config.ts` next
     to RoadMap (e.g. `BookOpen` or `FileText` icon).

### 6. Brainstorm: fix empty themes and add idea expansion

Files:
- `src/modules/bunny-tools/src/modules/tools/brainstorm/BTBrainStorm.Prompt.ts`
- `src/modules/bunny-tools/src/modules/tools/brainstorm/BTBrainStorm.Server.ts`
- `src/modules/bunny-tools/src/modules/tools/brainstorm/BTBrainStorm.Component.tsx`
- `src/modules/bunny-tools/src/modules/tools/brainstorm/BTBrainStorm.Output.tsx`

Steps:
1. **Empty theme fix**
   - Strengthen the prompt and schema description so every theme cluster must
     have a short non-empty `theme`.
   - In `BTBrainStorm.Server.ts`, trim `cluster.theme`; if empty, try a
     string `title`/`name` fallback, then `Theme {index + 1}`. Also drop empty
     ideas. Add a defensive fallback heading in `BTBrainStormOutputView`.
2. **Expansion data**
   - Add optional `expansion?: string` to `BTBrainStormIdea` and
     `BTBrainStormWildcard`. Existing saved outputs remain valid.
3. **Expansion server action**
   - Add `btExpandBrainStormIdea(params)` in `BTBrainStorm.Server.ts` accepting
     topic, constraints, cluster theme, idea, rationale, and AI config/temperature.
     Use `btGenerateText` to produce 300–500 words of Markdown with explicit
     sections (e.g. Overview, Why it matters, How to start, Risks/trade-offs, How
     to validate) and normalize errors as `brainstorm-expand`.
4. **Expansion UI**
   - Add an expand icon button (e.g. `Maximize2`) on each cluster idea and
     wildcard in `BTBrainStormOutputView`.
   - If an expansion already exists, open a Markdown modal immediately without
     an AI call. Otherwise, in live mode, open the modal in loading state, call
     the server action, and update the output state immutably so the expansion
     is saved with the brainstorm. Show per-idea loading/error states.
   - Pass an `onExpandIdea` callback from `BTBrainStormComponent`; saved-output
     rendering passes no generation callback, so existing expansions remain
     viewable read-only.

### 7. App Editor: larger output modal and HTML download

Files:
- New: `src/modules/bunny-tools/src/modules/tools/app-editor/BTAppEditor.Preview.tsx`
- `src/modules/bunny-tools/src/modules/tools/app-editor/BTAppEditor.Component.tsx`
- `src/modules/bunny-tools/src/modules/tools/app-editor/BTAppEditor.Output.tsx`
- `src/modules/bunny-tools/src/modules/shared/BTSavedOutputView.tsx`

Steps:
1. Extract the duplicated preview iframe into a shared client component that
   takes `files`, a title, and an optional height. It should own the preview
   key/refresh state and `bt-app-error` message listener.
2. Add header actions in the shared preview:
   - `Refresh` (existing behavior).
   - `Maximize2` / “Large view”: opens a `BTModal` (wide, e.g.
     `max-w-[96vw]`) containing the same sandboxed iframe at a larger height
     (`h-[75vh]`), with refresh/close controls.
   - `Download HTML`: download the `btBuildAppPreviewHtml(files)` document as
     `{slug}.html` with `text/html;charset=utf-8` via `btDownloadText` and
     `btSlugify`.
3. Use the shared preview in both `BTAppEditorComponent` (live editable app)
   and `BTAppEditorOutputView` (saved app). Add an optional `title` prop to the
   output view and pass `run.title` from `BTSavedOutputView` so HTML filenames
   are meaningful.
4. Keep the existing metadata records and code tabs unchanged.

### 8. Prompt Refiner: initial baseline and Prompt Studio comparison

Files:
- `src/modules/bunny-tools/src/modules/tools/prompt-refiner/BTPromptRefiner.Prompt.ts`
- `src/modules/bunny-tools/src/modules/tools/prompt-refiner/BTPromptRefiner.Server.ts`
- `src/modules/bunny-tools/src/modules/tools/prompt-refiner/BTPromptRefiner.Component.tsx`
- New: `src/modules/bunny-tools/src/modules/tools/prompt-refiner/BTPromptRefiner.Studio.tsx`

Steps:
1. **Candidate evaluation server action**
   - Add `btEvaluatePromptCandidate({ prompt, testInput, context? })` in
     `BTPromptRefiner.Server.ts`. Validate both strings, run `btGenerateText`
     with the candidate prompt as the system prompt and `testInput` as the user
     message, use the current `aiConfig`/temperature, and normalize errors as
     `prompt-refiner-studio`. Do not mix agent/skills into the comparison so
     prompt differences are isolated.
2. **Prompt Studio UI**
   - Build candidates from: the original `input.initialPrompt` (baseline),
     every existing refined version, the current refined output if not already
     present, and user-added custom variants. Custom variants are editable
     prompt textareas and can be added/removed (cap at a small number, e.g. 6
     total candidates).
   - Provide a test input textarea. Add a “Compare outputs” button that calls
     `btEvaluatePromptCandidate` for each candidate (parallel with per-candidate
     loading/error state) and displays each result side by side with the prompt
     label, Markdown output rendering, copy-output action, and an “Use this
     prompt” action that makes that candidate the current refined prompt.
   - Clear stale result states when a candidate prompt/test input changes. Keep
     studio state ephemeral.
   - Render the Studio under the refined prompt/output section when a refined
     output exists (baseline uses the initial prompt entered by the user).

### 9. Documentation

- Update `src/modules/bunny-tools/README.md` for the new `roadmap-content`
  route/nav item and summarize the changed behaviors: new session action,
  top-of-output save actions, readable Markdown export, Job Posting saved
  input/URL/title, Roadmap habit persistence/RoadMapContent, Brainstorm
  expansion, App Editor modal/HTML export, and Prompt Studio.

## Edge cases and failure modes

- No Dexie migration: new fields are optional on output blobs; fallback
  normalizers must tolerate legacy runs and missing arrays.
- Avoid `useEffect` loops when loading a saved run into the Job Posting form:
  use a stable callback and depend on `selectedRun?.id`.
- Roadmap auto-save can fail after a successful AI call; keep the generated
  explanation visible and show a retry/error path through existing error UI.
- Google iframe embedding may be blocked by the provider; keep the external
  “Open in new tab” action prominent in the search modal.
- Prompt Studio can make multiple AI requests; cap candidates, show per-card
  errors, and never let one failed candidate hide the other results.
- Saved-output exports must use the same formatter as live Download so `.md`
  files never contain raw JSON object strings.
- New session remounts the active tool route only; do not reset provider AI
  settings, voice settings, or persisted Library rows.

## Validation

Run from the repository root:
- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`

Manual checks:
1. Save a Job Posting review with a URL, select it from Saved, confirm posting
   content/background/source mode/URL reload into the input fields, the output
   shows the proposed title, and “Open original posting” opens a new tab.
2. Click the new-session action in several tool context bars; confirm only that
   tool's current session resets.
3. Confirm Copy / Download / Update Library appear in the Output header and
   still work; Download `.md` on a structured tool and verify nested objects
   render as readable Markdown.
4. In Roadmap, click skill/resource search icons and verify the iframe modal
   opens with loading fallback; generate a habit explanation, confirm the icon
   and counter update, the saved run updates, and the content appears on
   RoadMapContent; clicking the habit again opens the stored content without a
   new AI call.
5. In Brainstorm, verify theme clusters have non-empty headings and expanding
   an idea generates 300–500 words in a modal and persists with the saved run.
6. In App Editor, expand the preview modal and download the app as `.html`; open
   the file and verify the app still works.
7. In Prompt Refiner, open Prompt Studio, compare initial/refined/custom prompts
   against a test input, confirm outputs render independently, and use one
   candidate as the current prompt.
