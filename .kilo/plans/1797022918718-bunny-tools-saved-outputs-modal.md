# Bunny Tools — Saved Outputs Fullscreen Modal

## Goal

Replace the per-tool **Saved** dropdown in the Bunny Tools context bar with a
fullscreen modal that lists the current tool's saved outputs in a filterable,
sortable table, so browsing stays usable as saved records grow.

## Current State

- `src/modules/bunny-tools/src/modules/shared/BTSavedOutputsMenu.tsx` renders a
  native `<details>` dropdown listing runs for the current tool. Clicking a run
  calls `saved.selectRun(run)` and the Output pane (`BTToolLayout`) renders it.
- Mounted once in `BTToolContextBar.tsx` (`<BTSavedOutputsMenu />`), which is used
  by every tool page. Data source: `btDataDB.savedRuns` where `toolId` matches.
- Already-available helpers: `btDataDB` (`../../BTDataDatabase`),
  `btDeleteSavedRun`, `btSetRunStarred` (`../library/BTLibrary.Repository`),
  `btDownloadText` / `btExportFilename` / `btExportFormat`
  (`../../btFunctions.export`), `btErrorMessage` (`../../btFunctions`),
  `useBTSavedOutput` (`./BTSavedOutput.Context`), and the existing modal styling
  conventions in `BTLibrary.Component.tsx` / `BTDoctor.SearchModal.tsx`.
- `BTDoctor.Consultation.tsx` uses `BTToolContextBar` **outside**
  `BTSavedOutputProvider`; the saved-output UI must keep returning `null` there.

## Decisions (confirmed)

- Clicking a saved row **selects it in the existing saved-output context and
  closes the modal**, so it renders in the tool's Output pane exactly as today.
  No preview/duplication of output rendering inside the modal.
- Filters/columns: full set — search by title, content-type filter, starred-only
  toggle, sort control, columns for Title / Content type / Starred / Created.
- Row actions: star toggle, export (download), delete (with confirm), plus an
  "Open full Library" link in the footer.
- Large lists: scrollable table with a sticky header and an "X of Y" count. No
  pagination or infinite scroll.
- Scope is the current tool only (matches today's dropdown). The Library page is
  unchanged.

## Implementation Tasks

1. **Create `src/modules/bunny-tools/src/modules/shared/BTSavedOutputsModal.tsx`**
   (`"use client"`), exporting `BTSavedOutputsModal` and a default export.
   - Read context with `useBTSavedOutput()`; return `null` when it is `null`
     (preserves the Doctor consultation case).
   - Live query: `useLiveQuery(() => toolId ? btDataDB.savedRuns.where("toolId").equals(toolId).toArray() : Promise.resolve([]), [toolId])`.
   - Local state: `open`, `query`, `contentType` (`"all"` default), `starredOnly`,
     `sort` (`"newest" | "oldest" | "title"`), `error`.
   - `useMemo` to derive unique content types and the filtered/sorted list:
     case-insensitive title search, type filter, starred-only, and sort by
     `createdAt` desc/asc or title.
   - Trigger button (replaces the `<summary>`): `BookMarked` icon,
     `Saved (count)` (use total run count for the tool, `…` while `undefined`),
     `ChevronDown`. Clicking sets `open = true`.
   - Modal markup (only when `open`): backdrop `fixed inset-0 z-50 bg-black/50
     p-0 sm:p-4`, inner panel `flex h-full w-full flex-col overflow-hidden
     rounded-none border border-[#ece2d0] bg-white shadow-xl sm:h-[94vh]
     sm:max-w-[1200px] sm:rounded-2xl`. Stop propagation on the panel,
     `role="dialog"`, `aria-modal="true"`, label "Saved outputs for <tool>".
   - `useEffect` when open: Escape key closes; autofocus the search input via a
     ref. Backdrop click closes (match the existing modal convention).
   - Header: icon + "Saved outputs" title, tool short name, close `X` button.
   - Toolbar: search input (`Search` icon), content-type `<select>`, "Starred
     only" checkbox, sort `<select>` (Newest / Oldest / Title A–Z), a "Clear
     filters" button shown when any filter/sort is non-default, and `X of Y`.
   - Table in a `bt-scroll flex-1 overflow-auto` wrapper with
     `sticky top-0 z-10` header. Columns: Star, Title, Type, Created, Actions.
     Highlight the row matching `saved.selectedRun?.id`. Truncate the title and
     set `title` for full text. Hide Type/Created below `sm`
     (`hidden sm:table-cell`) and keep horizontal scroll as a fallback.
   - Row click: `saved.selectRun(run); setOpen(false)`.
   - Actions (each `stopPropagation` so they do not also select):
     - Star: `btSetRunStarred(run.id, run.starred !== 1)`.
     - Export: `btExportFormat`/`btExportFilename`/`btDownloadText`, stringifying
       non-string `output` (same as `BTLibrary.Component.tsx`).
     - Delete: `window.confirm`, `btDeleteSavedRun(run.id)`, and if
       `saved.selectedRun?.id === run.id` call `saved.clearRun()`.
     - Wrap async actions in try/catch and surface `btErrorMessage(...)` in an
       error banner inside the modal.
   - Empty states: loading spinner while `undefined`; "No saved outputs yet" when
     the tool has none; "No saved outputs match these filters" + Clear filters
     when the filtered list is empty.
   - Footer: filtered/total count, `Link` to `/modules/bunny-tools/library`
     ("Open full Library"), and a Close button.
2. **Update `BTToolContextBar.tsx`**: import and render `BTSavedOutputsModal`
   instead of `BTSavedOutputsMenu` (keep the same position in the flex row).
3. **Remove `BTSavedOutputsMenu.tsx`** after confirming no other imports
   (currently only `BTToolContextBar.tsx`; it is not re-exported from
   `index.ts`).

## Edge Cases / Notes

- Preserve the `useBTSavedOutput() === null` guard so `BTToolContextBar` used
  outside the provider (Doctor consultation) renders nothing extra.
- Keep filter/sort state for the page session; do not reset on each open.
- Deleting the currently selected run must clear the selected run so the Output
  pane returns to the live result.
- Follow existing inline `fixed` modal pattern; no portal needed (no transformed
  ancestor in the tool layout).
- No database schema or migration changes.

## Validation

- `npm run lint`
- `npx tsc --noEmit` (no project typecheck script exists)
- Manual, on at least one structured tool page and one text tool page:
  - Trigger shows the correct count; opening shows the table.
  - Search, content-type, starred-only, sort, and Clear filters behave.
  - Row click closes the modal and renders the run in the Output pane;
    "Back to current" and saved-run export/delete from the layout still work.
  - Star, export, and delete work from the modal; deleting the selected run
    clears the Output pane to live.
  - Escape and backdrop close; layout is usable on mobile widths.

## Out of Scope

- Changes to the standalone Library page or its filters.
- Multi-select/bulk actions, pagination, infinite scroll, or server-side search.
- In-modal preview of saved output content.
