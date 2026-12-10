# Bunny Tools Refinements — Implementation Plan

Source: `src/modules/bunny-tools/docs/pm/refinement.md`
Scope (confirmed): **all features in one phased plan** — shared platform first, then per-tool redesigns.

## Goal

Turn the rough refinement notes into controlled, structured JSON outputs with custom UI for the noted tools, fix the sidebar close-on-navigate bug, add favorites + header AI provider selection, and add variable typing/opt-in inclusion.

## Confirmed decisions

- **Email**: an **Output mode selector** (`Standard` = plain AI text, `Structured` = JSON final email + explanation + copy, `Tone options` = JSON of 3 tone variants, pick one then copy), a separate **Plain-text toggle**, and a **Refinement instructions** box that re-runs against the last result.
- **Job Posting**: keep the existing rich typed analysis for save/export, and add a normalized `sections[]` layer (`{title, content, contentType: "markdown" | "bubble" | "json" | "list"}`) that drives a new custom UI.
- **Scope**: all 13 refinement items; generic AI output is replaced only where the notes call for a custom layout. Untouched tools (Diagram, Mock Data, Mental Model, Doctor) keep their current rendering.

## Non-goals

- No new AI providers or Helix changes.
- No multi-user/cloud persistence; everything stays local-first (Dexie + localStorage).
- No redesign of the Library, Agents, Skills, or unused tools.

---

## Phase 0 — Shared foundations

### 0.1 Types — `src/modules/bunny-tools/src/types/BTTypes.ts`
- Add `BTVariableType = "text" | "textarea" | "code"` and `BTVariable.type?: BTVariableType` (absent = `"text"`).
- Add output-section contracts:
  ```ts
  export type BTOutputContentType = "markdown" | "bubble" | "json" | "list";
  export interface BTOutputSection { title: string; content: string; contentType: BTOutputContentType; }
  ```
  Convention: `bubble`/`list` store newline-separated items; `json` stores `JSON.stringify(...)`; `markdown` stores markdown text.
- Add length contracts:
  ```ts
  export type BTLengthPreset = "small" | "medium" | "long" | "custom";
  export interface BTLengthSetting { preset: BTLengthPreset; words?: number; }
  ```
- Extend `BTArchitectureField` and `BTArchitectureFieldValue` with `guidance?: string` and `length?: BTLengthSetting`.
- Add favorites row:
  ```ts
  export interface BTUiPreferences { key: string; favoriteToolIds: string[]; updatedAt: string; }
  ```
  Add `export const BT_UI_PREFERENCES_KEY = "global";`

### 0.2 Persistence — `BTMigration.ts`, `BTDatabase.ts`
- `configureBTMigrations`: add `db.version(2).stores({ uiPreferences: "key" })` (keep version 1 unchanged).
- `BTDatabase`: add `public uiPreferences!: Table<BTUiPreferences, string>;` and a `BTRepository<BTUiPreferences>`; wire in constructor.
- No schema bump needed for `BTVariable.type` (non-indexed optional field).
- **Important**: do **not** add favorites to `advancedSettings` — `setTemperature` does a full-row `put` and would wipe it.

### 0.3 Shared renderers/helpers
- New `src/modules/bunny-tools/src/modules/shared/BTStructuredView.tsx`:
  - `BTSectionList({ sections }: { sections: BTOutputSection[] })` dispatching by `contentType`:
    - `markdown` → `RenderView format="markdown"` (from `@/src/modules/render`).
    - `json` → `RenderView format="json"`.
    - `bubble`/`list` → chip/card lists split on newlines (filter blanks).
  - `BTInlineCopyButton({ text, label? })` using `btCopyText`.
- Add `btGoogleSearchUrl(query: string): string` to `btFunctions.ts` returning `https://www.google.com/search?q=${encodeURIComponent(query)}`.
- Add `gamerIdeas: 5` (and any needed numeric caps, e.g. `musicPoemSections: 12`, `customWordTarget: 2000`) to `BT_LIMITS` in `btFunctions.ts`.
- New `src/modules/bunny-tools/src/modules/shared/BTVariableCodeEditor.tsx`: SSR-safe CodeMirror 6 editor (copy the minimal pattern from `bunny-dev/components/BDCodeEditor.tsx`, but keep it inside bunny-tools; do **not** import bunny-dev). Use `json`/`yaml`/`javascript` + plain mode. Dynamic-import to keep SSR safe.

### 0.4 Favorites store + hook
- New `src/modules/bunny-tools/src/modules/shell/BTFavorites.ts`:
  - `useBTFavorites()` → `{ favoriteIds: string[]; isFavorite(id): boolean; toggle(id): Promise<void>; }` via `useLiveQuery(() => btDB.uiPreferences.get(BT_UI_PREFERENCES_KEY))`.
  - Toggle writes `{ key, favoriteToolIds, updatedAt }` with dedupe; default `[]`.
- Add `src/modules/bunny-tools/src/modules/shell/BTFavoritesMenu.tsx`: header star dropdown (`<details>` popover is fine) listing `BT_TOOLS.filter(t => favoriteIds.includes(t.id))`, each a `Link` to `t.route`; empty state "No favorites yet — star tools in the catalog."

### 0.5 Variables opt-in — `BTToolContext.Hooks.ts`
- Change `useState<string[] | null>(null)` for `variableNames` to `useState<string[]>([])` so **no variables are selected by default** (user must opt in).
- Keep `selectedVariables`/`variablesMap` logic; `[]` means none. Verify `BTToolContextBar` renders `0/N` (its `??` fallback already handles `[]`).
- **Verify every template token is covered by the tool's `KNOWN_VALUES`** (input-derived values) so runs are not wrongly blocked:
  - email: draft, audience, tone, length, mustInclude
  - music-poem: mode, kind, style, theme, constraints
  - job-posting: none in template
  - architecture: idea
  - roadmap: idea, currentLevel, timeBudget, targetGoal
  - brainstorm: topic, constraints, ideaCount
  - gamer: genre, theme, audience, constraints, scope
  - ocr: targetFields
  - If any new token is added below, add it to that tool's `KNOWN_VALUES`.

---

## Phase 1 — Shell (sidebar, header, favorites, AI dropdown)

### 1.1 Sidebar no auto-close + persisted open state
Files: `BTShell.tsx`, `BTShell.sidebar.tsx`, `BTShell.config.ts`.

- Root cause: `Link` uses `onClick={onClose}`, so any nav click closes the sidebar (and on desktop `isOpen=false` collapses it to `w-0`).
- `BTShell`:
  - Persist the **open/closed** state in `localStorage` under a new key (e.g. `config.storageKey + "-open"` or `"bt-shell-sidebar-open"`).
  - Initialize `sidebarOpen`: after mount read storage; if unset, default **open on desktop** (`matchMedia("(min-width: 768px)")`) and **closed on mobile**. Avoid SSR mismatch by starting `false` and applying in `useEffect`.
  - Persist on every toggle/close.
- `BTShell.sidebar.tsx`:
  - Change nav `Link` click from `onClose` to a new `onNavigate` handler that closes **only on mobile** (`window.matchMedia("(max-width: 767px)").matches`). Keep the X button and backdrop on `onClose`.
  - Keep section-collapse persistence unchanged.

### 1.2 Header brand → catalog
File: `BTShell.header.tsx`.
- Wrap the brand icon + title in `<Link href="/modules/bunny-tools">` (whole title is the click target to "go to all bunny tools").

### 1.3 AI provider/model dropdown in header
- New `src/modules/bunny-tools/src/modules/settings/BTAIProviderMenu.tsx` (client):
  - Use `useBTAISettings()`; on change call `saveAISettings({ provider, model, temperature: aiConfig.temperature })`.
  - Two compact `<select>`s populated from `HELIX_PROVIDER_LABELS`, `HELIX_AI_MODELS`, `isHelixProvider` (exported from `@/src/modules/helix`). Provider change selects the provider's first model.
  - Render in `BTShell.header.tsx` replacing the read-only badge (keep the text badge on very small screens or show provider/model inside the selects).
- Keep `AI Settings` page and `HelixAIProviderSelector` unchanged.

### 1.4 Favorites UI
- `BTShell.header.tsx`: render `<BTFavoritesMenu />` (star icon + dropdown).
- `BTCatalog.Component.tsx`: add a star toggle button on each card's top-right; `event.preventDefault()`/`stopPropagation()` so it does not open the tool. Highlight when favorited.
- Optional (recommended): `BTToolLayout.tsx` gets optional `favorite` props and shows a star beside the tool title. If added, wire each tool page to `useBTFavorites`. Keep optional to limit churn.

---

## Phase 2 — Per-tool output redesigns

General pattern for every tool below:
1. Extend `*.Prompt.ts` types/prompts and `*.Server.ts` schema/normalizer.
2. Add a `*.Output.tsx` custom renderer for the live result.
3. Keep `BTOutputView` for Library/export fallbacks (`btOutputToText`/`btStructuredToMarkdown` still work).
4. Reuse `BTSaveBar`; choose `contentType` per output mode.

### 2.1 Email
Files: `BTEmail.Prompt.ts`, `BTEmail.Server.ts`, `BTEmail.Component.tsx`, new `BTEmail.Output.tsx`.

- **Input** add: `contextType: string` (`none | conversation | emailed-to-me | idea | other`), `context: string`, `outputMode: "standard" | "structured" | "tones"`, `plainText: boolean`, `refinement?: string`.
- **Types**:
  - `BTEmailStructuredOutput { subject; body; explanation }`
  - `BTEmailToneOption { tone; subject; body }`
  - `BTEmailTonesOutput { explanation; options: BTEmailToneOption[] }`
  - `BTEmailResult = { mode: "standard"; text: string } | { mode: "structured"; ... } | { mode: "tones"; ... }`
- **Prompt/system**: include context type + detail, output-mode instruction, and refinement instructions (when present, revise the provided previous output rather than starting over). Add `context`/`contextType`/`outputMode`/`refinement` to `KNOWN_VALUES`.
- **Server** branch:
  - `standard` → `btGenerateText` (respect details context).
  - `structured` → `btGenerateStructured` schema `{ subject, body, explanation }`.
  - `tones` → `btGenerateStructured` schema `{ explanation, options: [{tone,subject,body}] }`; normalize to exactly up to 3.
  - Refinement: append the previous result + `refinement` to the user prompt and regenerate in the same mode.
- **Component**: add context type select + context textarea; output mode select; Plain-text toggle; Refinement textarea + "Refine" button (enabled when a result exists).
- **Output** `BTEmail.Output.tsx`:
  - Structured: subject line, body, Copy button, collapsible explanation.
  - Tones: 3 selectable cards; choosing one highlights it and enables Copy of that variant.
  - Respect `plainText`: render body as `whitespace-pre-wrap` and copy plain text (strip markdown in the copy helper only).
- **SaveBar** `contentType`: `text` for standard/plain, `json` for structured/tones.

### 2.2 Music & Poem
Files: `BTMusicPoem.Prompt.ts`, `BTMusicPoem.Server.ts`, `BTMusicPoem.Component.tsx`, new `BTMusicPoem.Output.tsx`.

- **Input** add: `lengthPreset: "small" | "medium" | "long" | "custom"`, `wordTarget: number`, `sentencesPerSection: number`, `sectionCount: number`.
  - Preset mapping (client): small ~60–120 words / 2–4 sentences / 2–3 sections; medium ~150–250 / 4–6 / 3–5; long ~350–600 / 6–8 / 5–8; custom uses the three numeric fields.
- **Server**: pass the numeric length constraints into the prompt; keep existing `{title, sections:[{label,content}], changeNotes}` schema; clamp counts via `BT_LIMITS`.
- **Component**: add preset select; when `custom`, show number inputs (words, sentences/section, sections). Add known values.
- **Output** `BTMusicPoem.Output.tsx`: title, labelled stanzas (`whitespace-pre-wrap`), change notes, inline "Copy piece" button. Keep `BTOutputView` for saved runs.

### 2.3 Job Posting
Files: `BTJobPosting.Prompt.ts`, `BTJobPosting.Server.ts`, `BTJobPosting.Component.tsx`, new `BTJobPosting.Output.tsx`.

- **Type**: add `sections: BTOutputSection[]` to `BTJobPostingOutput`.
- **Server** (after existing `normalize`): build sections from the typed analysis:
  - `coreMission` → markdown.
  - `frequencyAndWeighting` → `list` (one line per requirement: `requirement — frequency / weight`).
  - `painPoints`, `transferableSkills`, `redFlags`, `topicsToReview`, `mustHaves`, `niceToHaves` → `bubble` (newline-joined) or `list`.
  - `keywordCoverage` → `json` (array stringified) or `list`; choose `list` with `keyword — covered — suggestion`.
  - `counterResumeDescription` → markdown.
  - Keep the typed fields intact (export/save unchanged).
- **Output** `BTJobPosting.Output.tsx`: render `BTSectionList` with the section titles/contentTypes. Component switches its `output` render to this component.

### 2.4 OCR
File: `BTOcr.Component.tsx` (no server/prompt changes).

- Redesign input for images, not text:
  - Prominent drag-and-drop dropzone (`onDragOver`/`onDrop`) with thumbnails grid (`<img src={dataUrl}>`) and per-image remove.
  - "Add images" as the primary button; "Target fields" stays prominent.
  - Move text paste + text-file upload into a collapsed `<details>` labelled "Optional: paste text instead".
- Keep the existing `/api/bunny-tools/ocr/extract` path and CSV output. Add image count/PDF messaging in the dropzone.

### 2.5 Architecture
Files: `BTArchitecture.Prompt.ts`, `BTArchitecture.Server.ts`, `BTArchitecture.Component.tsx`, new `BTArchitecture.Output.tsx`.

- **Types**: `BTArchitectureFieldValue`/`BTArchitectureField` gain `guidance?` and `length?`.
  - `DEFAULT_ARCHITECTURE_FIELDS`: give each default field a short `guidance` and `length: { preset: "medium" }`.
  - Newly added fields start with empty guidance and no length.
- **Server**: extend `fieldsBlock` per field, e.g.:
  ```
  ### <label>
  Guidance: <guidance or "(derive this)">
  Target length: <small ~80-150 | medium ~200-350 | long ~400-700 | custom N> words
  <value or "(derive this)">
  ```
  Keep the existing schema; ensure `sections` mirrors the supplied fields.
- **Component**: per-field controls: label, guidance textarea, length select (Small/Medium/Long/Custom), and a custom-words number input (default 300). Persist `guidance`/`length` in saved templates (`architectureTemplates`) and restore on load.
- **Output** `BTArchitecture.Output.tsx`: sections as cards, trade-offs as rows, risks/next steps/open questions as chips. Layout uses `BTSectionList` or direct cards.

### 2.6 RoadMap
Files: `BTRoadMap.Prompt.ts`, `BTRoadMap.Server.ts`, `BTRoadMap.Component.tsx`, new `BTRoadMap.Output.tsx`, plus server actions.

- **Input/UI**:
  - "Current level" becomes a select: Beginner / Intermediate / Advanced / Expert / Custom; Custom reveals a text input; store the resolved string in `currentLevel`.
  - Add an **AI assist** button next to Time budget / Target goal that calls a new `btSuggestRoadmapInputs({ idea, currentLevel, aiConfig, temperature })` and fills empty (or all, with a confirm) fields.
- **Server actions** in `BTRoadMap.Server.ts`:
  - `btSuggestRoadmapInputs` → structured `{ timeBudget, targetGoal, currentLevel }` (client fills fields).
  - `btExpandHabit({ habit, theme, aiConfig, temperature })` → `btGenerateText` returning ~300–500 words about the habit (markdown).
- **Output** `BTRoadMap.Output.tsx`:
  - Summary header.
  - **Interactive phases**: accordion/tabs (first open); each shows duration, goals, milestones, action items, practice projects.
  - **Skills**: bubble chips with a mini search icon button → `window.open(btGoogleSearchUrl(skill), "_blank", "noopener,noreferrer")`.
  - **Habits**: chips with a mini article icon → modal that calls `btExpandHabit` and renders the markdown (loading/error states).
  - **Resources**: cards/chips with a search icon link to Google search (new tab).
- Keep `contentType="markdown"` for save/export.

### 2.7 BrainStorm
Files: `BTBrainStorm.Component.tsx`, new `BTBrainStorm.Output.tsx` (no server/prompt change).

- Custom renderer over the existing structured output:
  - Theme clusters as cards; ideas with rationale; wildcard cards with "why it might work"; experiments as cards with a success-metric badge.
- Component uses the custom output component for live results; Library keeps generic rendering.

### 2.8 Gamer (multiple ideas)
Files: `BTGamer.Prompt.ts`, `BTGamer.Server.ts`, `BTGamer.Component.tsx`, new `BTGamer.Output.tsx`.

- **Input** add `ideaCount: number` (default 1, options/cap 1–`BT_LIMITS.gamerIdeas`).
- **Schema**: change to generate multiple concepts, e.g. `{ ideas: BTGamerIdeaConcept[] }` where each concept keeps `{concept, coreLoop, mechanics, progression, contentPlan, mvp, risks}`.
- **Server**: build schema from the per-idea object; normalize `ideas` array and cap to `ideaCount`/limit. Keep a legacy-safe normalizer if needed.
- **Output** `BTGamer.Output.tsx`: card/tab per idea; inside each, the progression is an interactive stepper/bubble timeline; mechanics/mvp/risks as chips. Component renders this component.
- **SaveBar** title from first idea's concept (fallback to input theme/genre).
- Note: old saved runs with the previous single-concept shape still render through `BTOutputView`/`btStructuredToMarkdown`.

---

## Cross-cutting: "AI output should be structured JSON"

- Already true for most tools; this plan enforces it by giving every redesigned tool an explicit JSON schema + typed normalizer + custom renderer instead of `btStructuredToMarkdown` for live results.
- Leave `BTOutputView` as the fallback for Library, raw text, CSV, and any untouched tool.
- Do not change save/download semantics: `btOutputToText`/`btStructuredToMarkdown` remain the canonical export path.

---

## Validation

Run from repo root:
```
npm run lint
npx tsc --noEmit
npm run build
```

Manual checks:
- Sidebar: on desktop, clicking nav links keeps it open; reload preserves open/closed; section collapse still persists; on mobile, nav closes the drawer.
- Header title navigates to `/modules/bunny-tools`; favorites star toggles persist across reload and appear in the header dropdown; AI dropdown changes persist and match AI Settings.
- Variables: new variable type switches editor (text / textarea / code); tools start with **0** variables selected; selecting one includes it; a template token with no selected variable blocks the run.
- Email: each mode renders correctly; plain-text toggle; refinement re-runs; copy works.
- Music & Poem: length controls constrain output; stanzas render.
- Job Posting: sections render with bubble/list/json/markdown; save still works.
- OCR: drag-and-drop images, thumbnails, removal, extraction.
- Architecture: per-field guidance/length persisted in templates; output sections.
- RoadMap: level select/custom; AI assist fills fields; phase accordion; skill search opens new tab; habit modal returns 300–500 words; resource search links.
- BrainStorm and Gamer: custom layouts; Gamer generates N ideas.
- Library: old and new saved runs still render/download.

---

## Risks & assumptions

- **Opt-in variables changes defaults**: all template tokens are covered by `KNOWN_VALUES` above; if a new `{{token}}` is added to any template, add it to that tool's `KNOWN_VALUES` or runs will block.
- **Hydration**: sidebar/AI header widgets read browser APIs only inside `useEffect`; start with SSR-safe defaults.
- **CodeMirror**: dynamic import for SSR safety; do not import `bunny-dev`/`bunny-studio` feature code (module boundary from `README.md`).
- **Schema/type changes** (Gamer `ideas[]`, Job Posting `sections[]`, Architecture fields): old Dexie rows and saved runs may lack new fields — treat as optional and keep generic fallbacks.
- **Favorites persistence** uses a new Dexie table (`uiPreferences`) to avoid the full-row `put` wipe risk in `advancedSettings`.
- **Sidebar open-state key**: use a distinct key from the existing `bt-shell-collapsed-sections` so section state and open state do not collide.
- Update `src/modules/bunny-tools/README.md` "What is implemented" after implementation to reflect favorites, typed variables, and the redesigned outputs (documentation-only change at the end).

## Suggested execution order

1. Phase 0 (types, DB migration, shared renderer, favorites hook, variable type/opt-in).
2. Phase 1 (sidebar, header link, AI dropdown, favorites UI).
3. Tools in this order to reuse patterns early: Email → Music & Poem → Job Posting → BrainStorm → Gamer → OCR → RoadMap → Architecture.
4. Validation + README update.
