# Plan — Bunny Tools refinements

Source notes: `src/modules/bunny-tools/docs/pm/refinement.md`.

## Decisions and assumptions

- Follow the existing per-tool pattern: `Prompt.ts` (types + system/template), `Server.ts` (`"use server"`, schema + normalization), `Component.tsx`, optional `Output.tsx`, route page under `src/app/modules/bunny-tools/<id>/page.tsx`, and registration in `BTCatalog.tools.ts`, `BTShell.config.ts`, and `BTSavedOutputView.tsx` when a custom renderer is needed.
- Deliver all 9 new tools and 6 enhancements in phases so each phase ships independently and stays testable. Existing tool/saved-run shapes remain backward compatible.
- **Article Builder** (truncated intent): implement as a full draft builder (outline + sections + metadata), not just an outline generator.
- **Extractor extra 3 options**: add Key Facts, Entities & Relationships, and Study Questions alongside Summarizer, Timeline, and ELI5 Jargon Translator.
- **WorldBuilder map**: static/interactive Canvas map generated from normalized region/marker coordinates with labeled places and PNG export; no external map tile service.
- **Job Posting scraping**: best-effort server-side fetch only for allowlisted Indeed PH and JobStreet PH hosts. Do not attempt to bypass captchas/anti-bot; return a clear error and let the user paste content.
- **Gemini deep link**: build `https://gemini.google.com/app?prompt=<encoded>` and show the extension requirement tip with the Chrome Web Store link; always provide Copy prompt as fallback because the URL prompt parameter only auto-submits with the extension.
- Out of scope: cloud sync, auth/multi-user, server persistence, PDF parsing, background scraping queues, bypassing site protections.

## Phase 0 — Shared foundations

1. **Shared UI primitives**
   - Add `BTSlider` to `src/modules/bunny-tools/src/modules/shared/BTForm.tsx` (label, value display, min/max/step).
   - Add `BTModal` in `shared/BTModal.tsx`: overlay, Escape/backdrop close, configurable width/height, `max-h-[90vh]` with scrollable body. Reuse for Architecture field adjust and any new-tool modals.
   - Extend `BTVariableCodeEditor.tsx` with an `html` language option (add `@codemirror/lang-html` dependency and dynamic import); reuse it for App Editor tabs.

2. **Versioned saved runs foundation**
   - Extend `BTTypes.ts` and `BTSavedRun` with optional non-indexed fields: `versions?: BTRunVersion[]` and `currentVersionId?: string`, where `BTRunVersion = { id, createdAt, label, instruction?, output }`. No Dexie version bump is required because these fields are not indexed.
   - In `library/BTLibrary.Repository.ts`: extend `btSaveRun` to accept `versions`/`currentVersionId`; add `btUpdateSavedRun(id, patch)` and `btAppendSavedRunVersion(id, version)`.
   - Extend `BTSaveBar.tsx` props with optional `versions`, `currentVersionId`, `savedRunId`, and `onSaved(run)` so a tool can save once and update the same library record afterward.
   - Update `BTLibrary.Component.tsx` and `BTToolLayout.tsx` minimally to show version count and preserve legacy runs without versions.

3. **Shared limits and helpers**
   - Add tool limits to `BT_LIMITS` in `btFunctions.ts` (article target words, world regions/markers, conversation turns, meeting action items, extractor size, app editor file/excerpt caps).
   - Add `btGeminiPromptUrl(prompt)` helper (client-safe) and any generic URL-validation helpers for scraping.

## Phase 1 — Existing tool enhancements

### 1. BrainStorm
- `BTBrainStorm.Prompt.ts`: adopt the sharper facilitator rules from `docs/pm/brainstorm.md` (no clichés, distinct clusters, one-sentence rationales, sideways wildcards, experiments with action + signal + timebox/falsification, interactive continuation). Add input fields `mode` (`Divergent / Wild`, `Practical / Ship-Fast`, `Contrarian / Red-Team`, `System / Architecture`) and `steeringNotes`/focus; extend output with optional `followUpPrompts: string[]` and optional experiment fields `timebox`/`falsification`.
- `BTBrainStorm.Server.ts`: pass mode instructions into the prompt; include optional previous/selected ideas context for follow-ups; add schema/normalization for new optional fields; keep old outputs valid.
- `BTBrainStorm.Component.tsx`: replace `BTNumberInput` for idea count with `BTSlider` (3–`BT_LIMITS.brainstormIdeas`); add mode select and steering notes field; pass prior output/selected ideas when running a follow-up.
- `BTBrainStorm.Output.tsx`: render clickable follow-up prompt chips and per-idea/wildcard/experiment actions (`Explore deeper`, `Turn into experiment`, `Challenge / poke holes`) through optional callbacks. Saved-output rendering remains static when callbacks are absent.

### 2. Gamer
- `BTGamer.Prompt.ts`: add `geminiPrompt: string` to each idea, instructing the model to output a ready-to-paste “generate a game” prompt for that concept.
- `BTGamer.Server.ts`: add the field to the structured schema and normalization.
- `BTGamer.Output.tsx`: per-idea prompt box with Copy, an `Open in Gemini` link via `btGeminiPromptUrl`, and a visible tip linking to the Gemini URL Prompt extension (`https://chromewebstore.google.com/detail/gemini-url-prompt/kdbgjkfdooaiompgeckjbegnnccchmma`). Hide gracefully on legacy saved outputs lacking the field.

### 3. Consultations (Doctor)
- `BTDoctor.SearchModal.tsx`: enlarge the iframe modal — use a flex column dialog at ~`90vh`, header/footer fixed, iframe `flex-1 min-h-[70vh]` (remove the cramped `h-[58vh]` cap).
- Possible conditions: add `possibleConditions: string[]` to `BTDoctorOutput` (`BTDoctor.Prompt.ts`), schema/prompt wording (“possible conditions to discuss, not a diagnosis”), normalization in `BTDoctor.Server.ts`, and a clearly labeled section in `BTDoctor.Output.tsx`. Treat missing values in old saved consultations as `[]`.
- AI-assisted question answers:
  - Add `btAnswerDoctorQuestion({ question, consultationOutput, context? })` server action in `BTDoctor.Server.ts` with structured output `{ answer, caveats: string[], disclaimer }`; enforce non-diagnostic wording and reuse de-identification; never send patient identifiers.
  - Add an `AI answer` button on each question in `BTDoctor.Output.tsx`, rendering an inline answer panel with loading/error/disclaimer (new small component `BTDoctor.QuestionAnswer.tsx`).
  - Wire in `BTDoctor.Consultation.tsx` (live context) and `BTDoctorConsultationDetail.tsx` (saved provider/model context). Reuse the existing consent gate/localStorage consent key before calling AI.

### 4. Diagram
- `BTDiagram.Prompt.ts` / `BTDiagram.Types.ts` / `BTDiagram.Server.ts`: add optional input `complexity` (`compact | balanced | detailed`) controlling the prompt and node/edge cap, and optional `splitProcesses: boolean`. When splitting, instruct the model to identify each distinct process in the description and return one diagram per process; define `BTDiagramCollection = { diagrams: BTDiagramConfig[] }` and normalize each diagram with existing `btNormalizeDiagram`.
- `BTDiagram.Component.tsx`: add Complexity select and “Generate a diagram per process” checkbox; hold `diagrams[]` + active tab; render Mermaid for the active diagram; toolbar/export actions apply to the active diagram (and JSON exports the collection).
- Add `BTDiagram.Output.tsx` or a `case "diagram"` in `BTSavedOutputView.tsx`: structured collections render tabs with Mermaid; legacy saved Mermaid strings continue to use `BTOutputView`. Ensure copy/download exports combined Mermaid with titles.

### 5. Job Posting
- `BTJobPosting.Component.tsx` / `BTJobPosting.Prompt.ts`: add `sourceMode: "content" | "url"` and `url` input; UI toggle between Paste content and URL, URL field with `Get content from URL` button that calls the API route, shows loading/errors, and fills `posting` (capped at `BT_LIMITS.heavyTextField`). Keep background field and file upload.
- New API route `src/app/api/bunny-tools/job-posting/scrape/route.ts`:
  - Reuse `BT_API_TOKEN_HEADER`/`BT_API_TOKEN_ENV` validation and same-origin protection; reject non-allowlisted hosts.
  - Allowlist `ph.indeed.com` and `ph.jobstreet.com`; enforce URL shape:
    - Indeed `viewjob` URLs (`/viewjob?jk=...`): extract using embedded structured data/JSON-LD/text without depending on `[data-testid="viewjob-main-content"]`.
    - Other Indeed job pages: extract `[data-testid="viewjob-main-content"]`.
    - JobStreet URLs matching `https://ph.jobstreet.com/job/{number}`: extract job detail content (JSON-LD `JobPosting` or main description selector).
  - Add `BTJobPosting.Scrape.ts` (pure parser/normalization helpers) and a small HTML parser dependency (`node-html-parser`) or equivalent; use timeout, response-size cap, browser-like headers, and verify final redirect host stays allowlisted. Return `{ content, source, title? }` or a clear error for blocked/unsupported pages.
- Add client helper to call the route with `btApiHeaders()`; no scraping logic in the client bundle.

### 6. Architecture
- **Built-in templates**: add `BTArchitecture.Templates.ts` with 10 predefined templates (for example: SaaS MVP, E-commerce, Marketplace, Mobile App, AI/ML Product, Data & Analytics Platform, Internal Tool/Admin, Real-time Collaboration/Chat, API/Integration Platform, Legacy Modernization). Each has `id`, `name`, `description`, and field definitions reusing `BTArchitectureField`. Add a template picker in the component that loads fields while preserving the existing “Save template” user templates.
- **Adjust fields modal**: add `BTArchitecture.FieldOrderModal.tsx` using `BTModal`. Show only field titles (plus optional inline rename) with drag-and-drop reordering (native HTML5 drag events + keyboard up/down buttons for accessibility); Apply/Cancel updates existing field order without losing values/guidance/length. Place an `Adjust fields` button next to `Add field`.
- **Floating refinement bubble + versions**:
  - Replace the inline refinement chat section with a floating bubble (`BTArchitecture.RefineBubble.tsx`) and floating panel fixed bottom-right; composer sends an instruction.
  - Add server action `btRefineArchitecture({ output, instruction, history?, context? })` returning `{ output: BTArchitectureOutput, changeSummary: string[] }` using structured generation (reuse the architecture output schema, no full-streaming chat output). The panel displays instruction/change-summary messages, but the primary effect is replacing the current output state.
  - Maintain `versions: BTRunVersion[]` in component state: initial generation is version 1; each refinement appends a version with instruction + output; provide a version selector/restore UI. Keep output history out of saved chat transcripts.
  - Saving uses `BTSaveBar` with `versions` and `currentVersionId`; track `savedRunId` after first save and update that saved run (via `btUpdateSavedRun`) on later refinements/saves instead of creating duplicates. `BTSavedOutputView` for Architecture renders a version selector for runs that have versions and falls back for legacy runs.

## Phase 2 — New tools

Register each tool in `BTCatalog.tools.ts`, add a nav item to `BTShell.config.ts`, add the route page, and wire `BTSavedOutputView` when a custom output view is needed.

### 7. Article Builder
- **ID/route/category**: `article`, `/modules/bunny-tools/article`, `writing`, saved as markdown.
- **Input**: topic/title, angle, audience, tone, target length (use `BTLengthSetting` or word target), keywords, optional notes/sources.
- **Output**: `title`, `subtitle`, `slug`, `metaDescription`, `summary`, `sections[]` (`heading`, markdown `content`), `tags[]`, `readingTimeMinutes`.
- **Files**: `BTArticle.Prompt.ts`, `BTArticle.Server.ts` (structured schema + normalization), `BTArticle.Component.tsx`, `BTArticle.Output.tsx` (section cards + markdown preview).
- **Notes**: cap target words; offer Copy/Download/Save via `BTSaveBar`; normalize empty fields and clamp section count.

### 8. WorldBuilder & Lore Builder
- **ID/route/category**: `world-builder`, `/modules/bunny-tools/world-builder`, `creative`, structured object saved with a custom renderer.
- **Input**: world name/seed, genre, tone, scope, focus areas (geography, factions, history, magic/tech, culture, conflicts), constraints/notes.
- **Output**: `overview`, `regions[]` (name, description, terrain/climate, key locations), `factions[]`, `eras[]`, `magicOrTech`, `conflicts[]`, `hooks[]`, and `map` (`width`, `height`, `regions[]` with polygon points, `markers[]` with label/kind/coordinates normalized to 0–1000).
- **Map canvas**: `BTWorldBuilder.MapCanvas.tsx` renders polygons, terrain colors, markers, and names on `<canvas>`; include legend and PNG download (`canvas.toBlob`). Tabs: Lore / Map.
- **Files**: `BTWorldBuilder.Prompt.ts`, `.Server.ts`, `.Component.tsx`, `.Output.tsx`, `.MapCanvas.tsx`; register `case "world-builder"` in `BTSavedOutputView`. Clamp coordinates and count regions/markers in normalization.

### 9. Extractor
- **ID/route/category**: `extractor`, `/modules/bunny-tools/extractor`, `analysis`, structured output saved as markdown/custom view.
- **Input**: document text or `.txt`/`.md` upload, plus extractor option selector. Drive options from an expandable registry (`BTExtractor.Modes.ts`) so adding an option is a registry entry, not UI/server branches.
- **Modes**: Summarizer, Timeline Extractor, ELI5 Jargon Translator, plus recommendations Key Facts, Entities & Relationships, and Study Questions (Q&A). Each registry entry defines `id`, `label`, `description`, prompt/system, schema, max tokens, and normalizer.
- **Server**: single `btRunExtractor(input, mode, context)` dispatch action using the registry (keep non-async helpers/types in non-`"use server"` files per Next server-action rules).
- **Output**: common `{ mode, title, overview, sections: BTOutputSection[] }` plus mode-specific data; timeline renders chronologically, jargon renders term/plain-language cards, others render structured sections. Include Copy/Download/Save.

### 10. Task Builder
- **ID/route/category**: `task-builder`, `/modules/bunny-tools/task-builder`, `planning`, markdown.
- **Input**: inquiry/goal, context, constraints, desired outcome, optional deadline/effort.
- **Output**: `title`, `summary`, `assumptions[]`, `steps[]` (`order`, `action`, `details`, `doneWhen`, optional `owner`/`estimate`), `checklist[]`, `risks[]`, `openQuestions[]`, `definitionOfDone[]`.
- **Files**: standard four files; custom output view with ordered steps, checkable checklist (local UI state only), and markdown export.

### 11. Prompt Refiner
- **ID/route/category**: `prompt-refiner`, `/modules/bunny-tools/prompt-refiner`, `engineering`, structured + interactive refinement.
- **Input**: initial prompt, goal/target task, optional target model, constraints.
- **Flow**: generate a refined prompt, then interactive refinement turns. Add server action `btRefinePrompt({ currentPrompt, instruction, history?, context })` returning `{ prompt, changes: string[], suggestions?: string[] }`; use structured generation for reliable prompt replacement. Maintain a chat panel plus version history using the shared `BTRunVersion` model; allow restoring a version and copy/save the selected version. Save to library with versions where applicable.

### 12. App Editor
- **ID/route/category**: `app-editor`, `/modules/bunny-tools/app-editor`, `engineering`, structured object with custom renderer.
- **Models** (`BTAppEditor.Types.ts`):
  - Files: `{ ui: string; css: string; logic: string }`.
  - Metadata: `uiMeta: Array<{ id: string; purpose: string }>` (element IDs and purpose exposed to logic) and `logicMeta: Array<{ name: string; parameters: string; purpose: string }>` (functions/parameters/purpose exposed to UI). Keep metadata in sync with files and pass only metadata + excerpts, never whole files, during refinement.
- **Initial generation**: `btGenerateAppEditor(input, context)` returns `{ files, uiMeta, logicMeta, summary }` using structured output; validate/reconcile metadata IDs against HTML `id`/`data-bt-id` attributes and JS function names.
- **Refinement patch protocol**:
  - Add pure helper `btBuildEditorExcerpts(files, instruction, meta)` in `BTAppEditor.Patch.ts`: for each file, collect matching lines/identifiers relevant to the instruction, send the first 10 and last 10 matches (all if fewer), with line numbers; when no matches, send only file metadata + first/last few lines, never the whole file over the cap.
  - `btRefineAppEditor({ files, meta, excerpts, instruction, context })` returns `{ patches: Array<{ file: "ui"|"css"|"logic"; find: string; replace: string; reason: string }>, metaUpdates? }`.
  - Client applies exact-match find/replace patches only when the anchor matches exactly once; collect conflicts (0 or multiple matches) and show them without overwriting the file. Never accept a “replace whole file” patch unless explicitly allowed by a fallback action.
- **Editor UI**: left side tabs `UI` / `CSS` / `Logic` using the CodeMirror wrapper; right side isolated preview iframe built by `btBuildAppPreviewHtml(files)` (`<!doctype html>` + `<style>` + UI + `<script>`). Use `sandbox="allow-scripts allow-forms allow-modals"` (no `allow-same-origin`); inject an error handler posting runtime errors to the parent to display a banner; preview refresh button/reset key.
- **Files**: `.Prompt.ts`, `.Types.ts`, `.Patch.ts`, `.Server.ts`, `.Component.tsx`, `.Output.tsx`; register `case "app-editor"` in `BTSavedOutputView`. Add limits for file size/excerpt size.

### 13. Regex Generator
- **ID/route/category**: `regex-generator`, `/modules/bunny-tools/regex-generator`, `engineering`, structured output.
- **Input**: description/goal, sample text, target flavor (JavaScript, Python, PCRE, Go, Java), mode (single regex, log parser, text extraction rules), optional flags.
- **Output**: `pattern`, `flags`, `flavor`, `explanation[]` (token/part + meaning), `examples[]` (sample + matches/groups), `captureGroups[]`, `logParser?` (named fields/pattern), `extractionRules[]`, `edgeCases[]`, `warnings[]`.
- **Client tester**: compile/run JS-compatible patterns against sample text with `new RegExp` in try/catch, highlight matches/capture groups; handle unsupported flavor syntax with a clear warning. Copy pattern/explanation; no regex execution on the server.

### 14. Meeting Notes to Action Items
- **ID/route/category**: `meeting-notes`, `/modules/bunny-tools/meeting-notes`, `analysis`, markdown.
- **Input**: meeting title/date, attendees, notes/transcript, context.
- **Output**: `summary`, `decisions[]`, `actionItems[]` (`task`, optional `owner`, optional `dueDate`, `priority`, `context`), `openQuestions[]`, `risks[]`, `followUp`.
- **Files**: standard four files; grouped output view with checkable action items and markdown export.

### 15. Conversation Builder
- **ID/route/category**: `conversation-builder`, `/modules/bunny-tools/conversation-builder`, `creative`, structured custom view.
- **Input**: people count (2–8), topic, conversation length (short/medium/long or bounded turn count), tone, optional setting/objective/participant hints.
- **Output**: `participants[]` (`name`, optional role/description), `messages[]` (`speaker`, `text`, optional `intent`), `summary`, optional `keyMoments[]`.
- **Files**: standard four files; chat-bubble output view; clamp message count via `BT_LIMITS`; save markdown.

## Phase 3 — Integration, compatibility, and validation

1. **Registry/route integration**
   - Add all 9 new tools to `BTCatalog.tools.ts` (unique icons, categories, routes, modes, `savedContentType`, support flags) and `BTShell.config.ts` sections:
     - Writing: Article
     - Analysis: Extractor, Meeting Notes
     - Engineering: Prompt Refiner, App Editor, Regex Generator
     - Planning: Task Builder
     - Creative: WorldBuilder, Conversation Builder
   - Add route pages under `src/app/modules/bunny-tools/` and custom renderer cases in `BTSavedOutputView.tsx` for WorldBuilder, App Editor, Diagram collections, Architecture versions, and any custom new-tool outputs.
   - Update `README.md` tool table/routes/API list and shared limits documentation.

2. **Backward compatibility**
   - Verify old saved runs for Gamer, BrainStorm, Architecture, Diagram, Doctor, Job Posting still render without new fields.
   - Confirm `BTSavedOutputView` guards handle both legacy Mermaid strings and new diagram collections, old consultation outputs without conditions, and old architecture outputs without versions.

3. **Validation**
   - Run `npm run lint`, `npx tsc --noEmit`, and `npm run build`.
   - Manual checks per enhancement and tool: generate/save/reopen from library; version save/update/restore for Architecture and Prompt Refiner; BrainStorm slider/mode/follow-up actions; Gamer Gemini link + extension tip; Doctor modal height, conditions output, AI question answer consent/error paths; Diagram complexity/process split; Job Posting URL scraping for Both Indeed page/viewjob and JobStreet patterns plus unsupported/blocked URL errors; App Editor split files, excerpt size, patch conflict handling, sandboxed iframe isolation/error messaging; Extractor all 6 modes; WorldBuilder map render/export.
   - Verify API routes reject missing/invalid `x-bunny-tools-token` and non-allowlisted scrape URLs; verify no patient identifiers are sent in Doctor question-answer calls.

4. **Dependencies to confirm**
   - `@codemirror/lang-html` for App Editor UI highlighting.
   - `node-html-parser` (or equivalent lightweight HTML parser) for server-side job posting scraping.
