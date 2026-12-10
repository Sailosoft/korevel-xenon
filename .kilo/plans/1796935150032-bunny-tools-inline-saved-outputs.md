# Bunny Tools: Saved Outputs in the Tool Context Bar

## Goal

Expose a tool's saved outputs directly in the top context bar (the row that holds
Agent / Variables / Skills) on every Bunny Tool feature page. Selecting a saved
run must render it in the feature's Output pane using that feature's own custom
layout (e.g. Gamer idea tabs, Email tone cards, RoadMap accordion) while staying
on the feature route. No navigation to `/modules/bunny-tools/library` is required.

## Current behavior (context)

- Every tool page renders `<BTToolLayout>` with a `contextBar` prop built from
  `<BTToolContextBar state={ctx} .../>`.
- `BTToolContextBar` is a presentational client component showing Agent, Variables,
  and Skills controls (`src/modules/bunny-tools/src/modules/shared/BTToolContextBar.tsx`).
- `BTToolLayout` owns the two-column Input/Output frame and receives `output`,
  `toolbar`, and `saveBar` nodes from each tool (`.../shared/BTToolLayout.tsx`).
- Saved runs live in `BunnyToolsDataDB.savedRuns` and are only written by
  `btSaveRun`. Each custom tool saves its raw structured output object with
  `contentType: "markdown"` (e.g. Gamer `{ ideas: [...] }`, Email may save a JSON
  result or a plain string). Generic tools save strings (mermaid/csv/sql/text).
- The Library route renders saved runs through the generic `BTOutputView`, which
  converts structured objects to markdown and loses the custom layout.
- All 12 tool pages use both `BTToolLayout` and `BTToolContextBar`, so the change
  can be made entirely in shared components with **no per-tool Component edits**.

## Decisions

1. **Replace the Output pane** while a saved run is selected. Show a
   "Viewing saved output" banner with the run title/time, an Export action, a
   Delete action, and a "Back to current" action. Hide the live `toolbar` and
   `saveBar` while viewing a saved run so a saved result is never re-saved.
2. **Show only the current tool's saved runs** in the context-bar dropdown,
   newest first. The Library route still lists runs across all tools.
3. **Do not repopulate the input form** from the saved run (avoid clobbering the
   user's current work). Out of scope.
4. **Dispatch custom layouts by `toolId`**, not by `contentType`, because custom
   tools persist structured objects under `contentType: "markdown"`. Fall back to
   `BTOutputView` when the stored shape does not match the expected type.
5. **Reuse one renderer everywhere**: use the new saved-output renderer in the
   feature pane and in the Library modal so saved runs look consistent.
6. Load the per-tool custom renderers with `next/dynamic` (`ssr: false`) so a
   tool page does not pull every other tool's output code (RoadMap's custom view
   imports a server action). The generic fallback stays a static import.

## Files

New:
- `src/modules/bunny-tools/src/modules/shared/BTSavedOutput.Context.tsx`
- `src/modules/bunny-tools/src/modules/shared/BTSavedOutputView.tsx`
- `src/modules/bunny-tools/src/modules/shared/BTSavedOutputsMenu.tsx`

Edit:
- `.../shared/BTToolContextBar.tsx`
- `.../shared/BTToolLayout.tsx`
- `.../library/BTLibrary.Component.tsx` (modal renderer only)
- `src/modules/bunny-tools/README.md` and stale comments in
  `BTEmail.Output.tsx`, `BTBrainStorm.Output.tsx`, `BTMusicPoem.Output.tsx`

## Tasks (ordered)

### 1. Saved-output context (`BTSavedOutput.Context.tsx`)

Client module providing selection state scoped to one tool page.

- `BTSavedOutputProvider({ toolId, children })` holds
  `selectedRun: BTSavedRun | null` in `useState`.
- Value: `{ toolId, selectedRun, selectRun(run), clearRun() }`.
- Export `useBTSavedOutput(): value | null` using a nullable context default so
  the menu can render only when a provider exists.
- Use `"use client"` and the `BT...` naming convention.

### 2. Saved-output renderer (`BTSavedOutputView.tsx`)

Client component `BTSavedOutputView({ run }: { run: BTSavedRun })` that dispatches
on `run.toolId`. Add a small type guard helper (`btAsRecord`) and per-tool shape
checks; when a check fails, render the generic fallback:

```tsx
<BTOutputView output={run.output} contentType={run.contentType}
  emptyMessage="This saved run has no output." />
```

Mapping (use `next/dynamic(..., { ssr: false })` for the custom entries):

| toolId | Guard / input | Renderer |
|---|---|---|
| `email` | `typeof output === "string"` | `BTEmailOutput` with `{ mode: "standard", text: output }`, `plainText` from `contentType === "text"` |
| `email` | object with `mode` in `standard/structured/tones` | `BTEmailOutput` (`plainText={false}`) |
| `brainstorm` | object with array `themeClusters` | `BTBrainStormOutputView` |
| `gamer` | object with array `ideas` | `BTGamerOutputView` |
| `architecture` | object with array `sections` and `tradeoffs` | `BTArchitectureOutputView` |
| `job-posting` | object with array `sections` | `BTJobPostingOutputView` |
| `music-poem` | object with array `sections` and string `title` | `BTMusicPoemOutputView` |
| `roadmap` | object with array `phases` | `BTRoadMapOutputView` with `aiConfig={{ provider: run.provider as HelixAIProvider \| undefined, model: run.model }}` |
| `diagram` / `mock-data` / `ocr` / `mental-model` / `doctor` | — | generic `BTOutputView` fallback |

Provide a `loading` placeholder using the existing muted amber text style for
dynamic imports. Cast only after the guard passes.

### 3. Context-bar dropdown (`BTSavedOutputsMenu.tsx`)

Client component; reads `useBTSavedOutput()`.

- If no provider, render nothing.
- Load this tool's runs reactively:
  `useLiveQuery(() => btDataDB.savedRuns.where("toolId").equals(toolId).toArray(), [toolId])`,
  then sort by `createdAt` descending. `toolId` is indexed (schema v1).
- Render a `<details>` control styled like the Variables/Skills pickers:
  `<BookMarked /> Saved (n) <ChevronDown />`.
- Panel lists each run: truncated title, `contentType`, locale date/time; clicking
  a row calls `selectRun(run)` and closes the `<details>` (via a ref or
  `closest("details")`). Cap the panel height and make it scrollable.
- Empty state: "No saved outputs yet. Use Save to Library on a result." Include a
  subtle `Library` link as a secondary escape hatch (not required to use it).
- Handle `runs === undefined` with the existing `Loader2` spinner pattern.

### 4. Wire the menu into `BTToolContextBar.tsx`

- Import `useBTSavedOutput` and `BTSavedOutputsMenu`.
- At the end of the existing flex-wrap row, render `{saved && <BTSavedOutputsMenu />}`.
- Update the header comment (no longer purely presentational). Keep all existing
  Agent / Variables / Skills behavior unchanged.

### 5. Wire provider + saved rendering into `BTToolLayout.tsx`

Refactor so the existing markup moves into an inner `BTToolLayoutContent`
component in the same file, and `BTToolLayout` returns:

```tsx
<BTSavedOutputProvider toolId={tool.id}>
  <BTToolLayoutContent {...props} />
</BTSavedOutputProvider>
```

In `BTToolLayoutContent`, call `useBTSavedOutput()`:

- If `selectedRun` is null: render exactly as today (`toolbar`, live `output`,
  `saveBar`).
- If `selectedRun` is set, in the Output card:
  - Render a banner: `BookMarked` icon, "Viewing saved output", run title and
    timestamp, and a "Back to current" button calling `clearRun()`.
  - Render `<BTSavedOutputView run={selectedRun} />` in the scroll area.
  - Replace `saveBar` with row actions: **Export** (use `btOutputToText`,
    `btExportFormat`, `btExportFilename`, `btDownloadText`), **Delete**
    (`window.confirm` then `btDeleteSavedRun`, then `clearRun()`), and
    **Back to current**.
  - Do not render the live `toolbar` or live `saveBar`.
- Keep the Input column and header unchanged.
- Ensure the provider wraps `{contextBar}`, since the context bar consumes it.

### 6. Reuse the renderer in the Library modal

In `BTLibrary.Component.tsx`, replace the modal's `<BTOutputView ... />` with
`<BTSavedOutputView run={selected} />`. Leave list, search, filter, star, export,
and delete behavior untouched.

### 7. Docs / comments

- Update `README.md`: saved outputs are reachable inline from each tool's context
  bar and render with per-tool layouts; remove the "Library still uses the generic
  `BTOutputView`" claim.
- Update the stale "Library still renders ... generic BTOutputView" comments in
  `BTEmail.Output.tsx`, `BTBrainStorm.Output.tsx`, `BTMusicPoem.Output.tsx`.

## Edge cases

- **Legacy/mismatched shapes**: guards fall back to generic `BTOutputView`; never
  throw on unexpected data.
- **Email string vs object**: strings render through the standard email layout;
  structured/tones objects render through `BTEmailOutput`.
- **RoadMap habit expansion**: reconstruct `aiConfig` from `run.provider` /
  `run.model`; if absent, pass `undefined` and let the server default.
- **Deleted selection**: delete clears the selection; a run removed in another tab
  can still render from the in-memory snapshot until reload.
- **Context bar used without a provider**: menu renders nothing (hook returns
  null), preserving any future standalone usage.
- **No saved runs**: dropdown shows the empty state; live tool behavior is
  unaffected.

## Validation

1. `npm run lint`
2. `npx tsc --noEmit`
3. `npm run build` (per README)
4. Manual smoke test for at least Gamer, Email, RoadMap, and Diagram:
   - Save a result, open the new "Saved" dropdown, select a run.
   - Confirm the Output pane shows the tool's custom layout (not generic
     markdown) with the banner and Back/Export/Delete actions.
   - Confirm live toolbar and save bar are hidden while a saved run is shown.
   - Click "Back to current" and verify the live result returns.
   - Confirm the same saved run renders identically in the Library modal.
   - Confirm the dropdown empty state when the tool has no saved runs.

## Out of scope

- Populating the input form from a saved run.
- Cross-tool saved-output browsing inside a feature page.
- Changing the saved-run data model, Dexie schema, or save behavior.
