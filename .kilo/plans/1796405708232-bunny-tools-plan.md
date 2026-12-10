# Bunny Tools — Implementation Plan

> Source intent: create a new module, **Bunny Tools**, with its own app shell, routing, catalog, local-first data, and a collection of 12+ AI generation tools.
>
> Read `node_modules/next/dist/docs/` before adding layouts, pages, or route handlers. This repo uses Next.js 16 with breaking changes from older conventions.

## 1. Intent (preserved from the original draft)

Bunny Tools is a catalog of AI-assisted generation tools. Each tool takes user input, calls an AI model, and returns a structured or text result that can be reviewed, exported, and explicitly saved.

The module owns:

- Its own app shell.
- Its own routing and tool catalog.
- Universal AI settings (provider + model) used by every tool.
- Its own Dexie databases (separate from other modules).
- Shared entities: **Agents**, **Skills**, and **Variables**.
- 12 initial tools:
  1. Email rewriter
  2. Diagram builder (structured config → Mermaid)
  3. Job posting review (structured extraction)
  4. Architecture builder (template fields + generated architecture + chat)
  5. Mock data generator (fields → CSV / PostgreSQL seed)
  6. OCR / structured extraction
  7. Brainstorm
  8. Roadmap
  9. Music & poem
  10. Mental model
  11. Doctor-style concern organizer
  12. Gamer / game concept builder

## 2. Confirmed decisions

| Decision | Choice |
|---|---|
| Delivery scope | Full foundation + all 12 tools, phased |
| Databases | Two Dexie DBs: `BunnyToolsDB` (app config) and `BunnyToolsDataDB` (saved tool outputs) |
| AI execution | Helix server actions for one-shot structured/text tools; streaming API route for Architecture chat; dedicated AI SDK vision route for image OCR |
| Agents | Reusable personas (system instructions + optional provider/model + attached skills); AI-assisted drafting |
| Skills | Reusable markdown instruction fragments attachable to tools/agents; AI-assisted drafting |
| Variables | Named text/secret values shared across tools, referenced as `{{name}}` via Handlebars; AI-assisted suggestion |
| Tool routing | Explicit per-tool route folders under `/modules/bunny-tools/*` |
| Persistence | Explicit save only. No auto-save/history. Saved outputs live in `BunnyToolsDataDB` |
| Diagram | BT-specific structured diagram schema + `btToMermaid()`; render with the existing `render` module |
| OCR input | Text + images + plain-text files. PDFs are out of scope for v1 |
| Chat | Architecture Builder only in v1; other chat panels are later enhancements |

## 3. Architecture and boundaries

```
Browser (client components)
  ├─ BunnyToolsDB (IndexedDB)        app config: settings, agents, skills, variables, templates, preferences
  ├─ BunnyToolsDataDB (IndexedDB)    saved outputs only, explicit save
  ├─ Helix server actions            one-shot structured/text AI calls (server-only keys)
  ├─ /api/bunny-tools/chat/stream    Architecture chat streaming
  └─ /api/bunny-tools/ocr/extract    image → structured records (AI SDK generateObject)
```

Rules:

- Client components read/write Dexie only. Server actions never touch IndexedDB.
- The client resolves selected agents, skills, and variables from Dexie and passes serializable snapshots to server actions/routes.
- Server actions receive `BTRunContext` (agent instructions, skill contents, variable map, AI override) and compose the prompt server-side.
- Shared AI calls go through Helix (`HelixAIService` + `HelixAISchemaService`), mirroring `bunny-dev`'s `BDGeneration.Server.ts`.
- Do not import feature code from `bunny-dev` or `bunny-studio` into `bunny-tools`. Reuse only shared infrastructure: `helix`, `render`, `phaze`/Dexie, `uuid`, `zod`, `handlebars`.
- All AI keys stay server-side (`HELIX_AI_PROVIDERS` env keys). The client only sends provider/model identifiers.

## 4. Naming and folder conventions

Follow the requested convention:

- Files: `BT{FileName}.ts` / `BT{FileName}.tsx`.
- Classes/components: `BT...` (`BTEmailComponent`, `BTShell`).
- Hooks: `useBT...` (`useBTAISettings`).
- Objects: `btDB`, `btDataDB`, `btToMermaid`.
- Helper functions: `bt{Purpose}` in `btFunctions*.ts` (this is the "btFunctions" convention).
- Display labels may keep the original `BunnyTool...` names in the registry.

```
src/modules/bunny-tools/
  index.ts
  README.md
  src/
    index.ts
    BTStyle.css
    BTDatabase.ts
    BTDataDatabase.ts
    BTMigration.ts
    BTDataMigration.ts
    BTRepository.ts
    BTSecurity.ts
    btFunctions.ts
    btFunctions.template.ts
    btFunctions.prompt.ts
    btFunctions.export.ts
    btFunctions.image.ts
    types/
      BTTypes.ts
    modules/
      shell/            BTShell, header, sidebar, config
      catalog/          BTCatalog, BTCatalog.tools.ts (metadata registry)
      settings/         BTAISettings types/context/component
      agents/           BTAgent types/repo/server/UI
      skills/           BTSkill types/repo/server/UI
      variables/        BTVariable types/repo/server/UI
      library/          BTLibrary + saved-run repository
      generation/       BTGeneration.Server.ts + shared types
      shared/           BTToolLayout, input/output panels, pickers, save bar, error banner
      tools/
        email/
        diagram/
        job-posting/
        architecture/
        mock-data/
        ocr/
        brainstorm/
        roadmap/
        music-poem/
        mental-model/
        doctor/
        gamer/
```

App routes:

```
src/app/modules/bunny-tools/layout.tsx        BTShell + providers
src/app/modules/bunny-tools/page.tsx          internal catalog
src/app/modules/bunny-tools/ai-settings/page.tsx
src/app/modules/bunny-tools/agents/page.tsx
src/app/modules/bunny-tools/skills/page.tsx
src/app/modules/bunny-tools/variables/page.tsx
src/app/modules/bunny-tools/library/page.tsx
src/app/modules/bunny-tools/email/page.tsx
src/app/modules/bunny-tools/diagram/page.tsx
src/app/modules/bunny-tools/job-posting/page.tsx
src/app/modules/bunny-tools/architecture/page.tsx
src/app/modules/bunny-tools/mock-data/page.tsx
src/app/modules/bunny-tools/ocr/page.tsx
src/app/modules/bunny-tools/brainstorm/page.tsx
src/app/modules/bunny-tools/roadmap/page.tsx
src/app/modules/bunny-tools/music-poem/page.tsx
src/app/modules/bunny-tools/mental-model/page.tsx
src/app/modules/bunny-tools/doctor/page.tsx
src/app/modules/bunny-tools/gamer/page.tsx
```

API routes:

```
src/app/api/bunny-tools/chat/stream/route.ts
src/app/api/bunny-tools/ocr/extract/route.ts
```

## 5. Data model

### 5.1 Entity base

```ts
export interface BTEntity {
  id: string;        // uuidv7
  createdAt: string; // ISO
  updatedAt: string; // ISO
}
```

### 5.2 `BunnyToolsDB` — app config

| Table | Key/indexes | Purpose |
|---|---|---|
| `aiSettings` | `key, provider, model` | Singleton (`key = "global"`) universal provider/model |
| `agents` | `id, name, createdAt` | Reusable personas |
| `skills` | `id, name, createdAt` | Reusable instruction fragments |
| `variables` | `id, name, createdAt` | Universal `{{name}}` values |
| `architectureTemplates` | `id, name, createdAt` | Saved field arrangements for Architecture Builder |
| `toolPreferences` | `id, toolId, createdAt` | Last-used agent/skills/variables/options per tool |

```ts
export interface BTAISettings {
  key: "global";
  provider: HelixAIProvider;
  model: string;
  temperature?: number; // optional advanced default
}

export interface BTAgent extends BTEntity {
  name: string;
  description?: string;
  instructions: string;       // system persona
  provider?: HelixAIProvider; // optional override
  model?: string;
  skillIds: string[];
}

export interface BTSkill extends BTEntity {
  name: string;
  description?: string;
  content: string; // markdown instruction fragment
}

export interface BTVariable extends BTEntity {
  name: string;     // ^[a-z][a-z0-9_]*$
  value: string;
  description?: string;
  secret?: boolean; // masked in UI; still local-only
}

export interface BTArchitectureTemplate extends BTEntity {
  name: string;
  fields: Array<{ id: string; label: string; hint?: string }>;
}

export interface BTToolPreference extends BTEntity {
  toolId: string;
  agentId?: string;
  skillIds: string[];
  variableNames?: string[];
  options?: Record<string, unknown>;
}
```

### 5.3 `BunnyToolsDataDB` — saved tool outputs

| Table | Key/indexes | Purpose |
|---|---|---|
| `savedRuns` | `id, toolId, createdAt, starred` | Explicitly saved results |

```ts
export type BTSavedContentType =
  | "json" | "markdown" | "mermaid" | "csv" | "sql" | "text";

export interface BTSavedRun extends BTEntity {
  toolId: string;
  title: string;
  input: Record<string, unknown>;
  output: Record<string, unknown> | string;
  contentType: BTSavedContentType;
  agentId?: string;
  skillIds: string[];
  variableSnapshot?: Record<string, string>;
  provider?: string;
  model?: string;
  starred?: boolean;
  tags?: string[];
}
```

Rules:

- Only the **Save to Library** action writes to `BunnyToolsDataDB`.
- Deleting a saved run is a direct delete. No cross-DB cascade is needed.
- Do not store chat transcripts in v1; Architecture chat is ephemeral. Only the generated architecture result is savable.
- Secret variable values are stored locally as plain strings and masked in UI. Do not send them to any server except as rendered prompt content required for the run.

### 5.4 Repository

`BTRepository<TRow extends BTEntity>` mirrors `bunny-dev`'s `BDRepository`: `list/get/create/update/put/bulkPut/delete/deleteWhere/listWhere/count/clear`, with uuidv7 ids and timestamps.

## 6. AI runtime

### 6.1 AI settings resolution

Precedence (least → most):

```
Global AI Settings → Agent provider/model → Run/tool override
```

`btResolveAiConfig(global, agent, override)` returns `{ provider, model }`. Missing values fall back to Helix `default` provider/model.

### 6.2 Shared types

```ts
export interface BTRunContext {
  aiConfig?: { provider?: HelixAIProvider; model?: string; temperature?: number };
  agent?: { name: string; instructions: string };
  skills?: Array<{ name: string; content: string }>;
  variables?: Record<string, string>;
}
```

### 6.3 Prompt composition

`btComposePrompt` (pure, client/server safe):

- Renders the tool's prompt template with Handlebars using `variables`.
- Appends the agent persona under `## Agent Persona`.
- Appends selected skills under `## Skills` with each skill name and content.
- Returns `{ system, user, missingVariables }`.
- `btFindTemplateTokens(template)` detects `{{name}}` tokens. Missing declared variables block the run and are listed in the UI. Unknown tokens are treated as missing rather than silently emptied.

### 6.4 Server actions

`BTGeneration.Server.ts`:

- `btGenerateStructured({ system, user, schema, aiConfig, temperature, maxToken })` → Helix `doChatStructuredFallback`, normalized error messages.
- `btGenerateText(...)` → Helix `doChat`.
- `btDraftAgent({ description, aiConfig })` → structured `{ name, instructions, suggestedSkills }`.
- `btDraftSkill({ description, aiConfig })` → structured `{ name, content }`.
- `btSuggestVariables({ description, aiConfig })` → structured `{ variables: Array<{ name, description, sampleValue }> }`.

Each tool folder owns `{Tool}.Server.ts` (with `"use server"`) and, when needed, `{Tool}.Prompt.ts` and `{Tool}.Types.ts`.

### 6.5 Streaming route (Architecture chat)

`POST /api/bunny-tools/chat/stream`:

- Mirrors `bunny-studio`'s chat route: same-origin + token guard, `createOpenAICompatible`, `streamText`, peek first parts for upstream errors, return non-200 JSON on failure, otherwise plain text stream.
- Body: `{ messages, provider, model, temperature }`. System messages are filtered into `instructions`.
- Client composes the system prompt from the tool base + agent + skills + variables and sends it as a system message.

### 6.6 OCR vision route

`POST /api/bunny-tools/ocr/extract`:

- Accepts `{ images: string[] (data URLs), text?, targetFields?, provider?, model? }`.
- Uses AI SDK structured generation with a zod schema (`records: array of objects`, optional `notes`) and image content parts.
- Text-only OCR can use the Helix structured server action instead, avoiding the route.
- Reject PDFs and unsupported files with a clear message.

### 6.7 API security

Extend `src/proxy.ts`:

- Matcher: `["/api/bunny-studio/:path*", "/api/bunny-tools/:path*"]`.
- Same-origin check applies to both namespaces.
- Per-namespace token guard:
  - Bunny Studio: `NEXT_PUBLIC_BUNNY_STUDIO_API_TOKEN` + `x-bunny-studio-token`.
  - Bunny Tools: `NEXT_PUBLIC_BUNNY_TOOLS_API_TOKEN` + `x-bunny-tools-token`.
- Add `NEXT_PUBLIC_BUNNY_TOOLS_API_TOKEN=` to `.env.example`.
- `BTSecurity.ts` exports the header/env constants used by client fetch calls.

## 7. Shell, navigation, and catalog

### 7.1 Shell

Build a new `BTShell` (do not import `BSStudioShell` or `BDShell`):

- Sticky header: Bunny Tools brand, saved provider/model badge, catalog link, menu toggle.
- Sidebar sections:
  - Catalog
  - Writing: Email, Music & Poem
  - Analysis: Job Posting, OCR, Mental Model
  - Engineering: Diagram, Architecture, Mock Data
  - Planning: BrainStorm, RoadMap, Gamer
  - Personal: Doctor
  - Library: Saved Outputs
  - Configure: AI Settings, Agents, Skills, Variables
- Collapsible sections persisted in `localStorage`.
- Mobile drawer with overlay.
- Distinct theme: honey/amber + charcoal (different from Bunny Studio red and Bunny Dev blue). Put tokens in `BTStyle.css` / `BTShell.config.ts`.
- `layout.tsx` wraps children in `BTAISettingsProvider` and the shell.

### 7.2 Internal catalog

`BTCatalog` at `/modules/bunny-tools`:

- Search + category filter.
- Tool cards from `BT_TOOLS` metadata: name, description, mode badge (Structured/Text/Chat), support badges (Agent/Skills/Variables), route link.
- Empty state and “Saved outputs” shortcut.

### 7.3 Root catalog entry

Add Bunny Tools to `src/modules/catalogs/src/CatalogList.ts`:

- id `14`, name `Bunny Tools`, url `/modules/bunny-tools`.
- Add an `ai-tools` category to `CatalogApp["category"]`, `CATEGORY_LABELS`, and `CATEGORY_ORDER` in `Catalog.tsx`.
- Description: AI-powered generators for writing, analysis, engineering, planning, and creative work.
- Icon: `Sparkles` from `lucide-react`.

## 8. Tool contract

`BT_TOOLS` is client-safe metadata only (no server imports):

```ts
export type BTToolCategory =
  | "writing" | "analysis" | "engineering" | "planning" | "creative" | "personal";

export type BTToolMode = "structured" | "text" | "structured-chat";

export interface BTToolMeta {
  id: string;             // "email", "diagram", ...
  name: string;           // "BunnyToolEmail"
  shortName: string;      // "Email"
  description: string;
  category: BTToolCategory;
  route: string;          // "/modules/bunny-tools/email"
  icon: LucideIcon;
  accent: string;         // tailwind gradient / hex
  mode: BTToolMode;
  supportsAgent: boolean;
  supportsSkills: boolean;
  supportsVariables: boolean;
  savedContentType: BTSavedContentType;
  supportsChat?: boolean;
}
```

Each tool page is a thin client wrapper:

```tsx
"use client";
export default function EmailPage() {
  return <BTEmailComponent />;
}
```

Each tool component:

- Owns its form state and result state.
- Uses the shared `BTToolLayout` (input left / output right, stacked on mobile).
- Uses context pickers for agent/skills/variables when supported.
- Calls its server action with `{ input, context }`.
- Shows loading, error, empty, and result states.
- Provides Copy, Download, and **Save to Library**.
- Uses `btDownloadText` and render helpers from `btFunctions.export.ts`.

## 9. Per-tool specifications

| # | Tool (route) | Mode | Input | Output | Notes |
|---|---|---|---|---|---|
| 1 | Email (`/email`) | structured | Draft, audience, tone, length, must-include points | Subject, body, change summary, optional alternatives | Supports agent/skills/variables. Export `.md`/JSON. |
| 2 | Diagram (`/diagram`) | structured | Description, diagram type (flowchart/sequence/class/er/state/mindmap), direction | `BTDiagramConfig { type, direction, title, nodes[], edges[] }` | Client `btToMermaid(config)` → `RenderView format="mermaid"`. Raw Mermaid copy + `.mmd`/JSON export. Max 50 nodes / 100 edges. |
| 3 | Job Posting (`/job-posting`) | structured | Posting text (paste/upload .txt/.md), optional resume/background | Frequency & weighting; pain points; transferable skills; ghost-job/red flags; keyword coverage; counter-resume description; topics to review; true core mission; non-negotiable must-haves; wish-list/nice-to-haves | Render as accordion/tabs. Export `.md`/JSON. |
| 4 | Architecture (`/architecture`) | structured-chat | Business idea/concept; editable template fields (add/remove/reorder); saved templates | Sections per field (context, components, data, integrations, security, scalability, deployment, cost, trade-offs, risks, MVP, next steps) | Chat panel for trade-offs/improvements via streaming route. Save templates to `BunnyToolsDB`. Max 20 fields. |
| 5 | Mock Data (`/mock-data`) | structured | Table name, natural-language description, record count, output format (CSV/PgSQL) | AI-suggested editable fields; generated records; CSV or `INSERT` SQL | Two actions: suggest fields, generate records. Max 200 rows. Export CSV/SQL/JSON. |
| 6 | OCR (`/ocr`) | structured | Pasted text, images (data URLs), plain-text files, optional target field schema | Structured records + notes | Images → `/api/bunny-tools/ocr/extract`; text → Helix action. Export CSV/JSON. PDF rejected. |
| 7 | BrainStorm (`/brainstorm`) | structured | Idea/topic, constraints, idea count | Theme clusters, ideas with rationale, wildcards, next experiments | Max 30 ideas. Export `.md`/JSON. |
| 8 | RoadMap (`/roadmap`) | structured | Idea, current level, time budget, target goal | Skills, goals, milestones, action items, practice projects, phases | Max 12 phases. Export `.md`/JSON. |
| 9 | Music & Poem (`/music-poem`) | text/structured | Mode (generate/refine), kind (lyrics/poem), style, theme, existing text, constraints | Title, sections (verse/chorus/bridge or stanzas), change notes for refine | No audio/TTS in v1. Export `.md`/`.txt`. |
| 10 | Mental Model (`/mental-model`) | structured | Decision/problem, context, options, constraints | First-principles breakdown, assumptions, second-order consequences, biases, options with pros/cons, recommendation, journal prompts | Export `.md`/JSON. |
| 11 | Doctor (`/doctor`) | structured | Concerns, symptoms, history, records (text) | Summary, possible considerations (not diagnosis), questions to ask, specialist/facility type, urgency/red flags, disclaimer | Medical disclaimer required. Local-only; save optional. Export `.md`/JSON. |
| 12 | Gamer (`/gamer`) | structured | Genre/theme, audience, constraints, desired scope | Game concept, core loop, mechanics, progression stages, content plan, MVP, risks | Export `.md`/JSON. |

Shared limits:

- Text fields: 100,000 characters max per field (OCR/job posting 50,000).
- Images: max 5 per run; resize client-side to ≤ 1600px and ≤ 4 MB data URL via `btFunctions.image.ts`.
- Architecture fields: 20; diagram nodes: 50; brainstorm ideas: 30; roadmap phases: 12; mock rows: 200.

## 10. Shared tool UX

`src/modules/bunny-tools/src/modules/shared/`:

- `BTToolLayout` — title/description header, two-column input/output, context bar, run/save bar.
- `BTInputPanel`, `BTOutputPanel`.
- `BTRunButton` — disabled while running or when required variables are missing.
- `BTAgentPicker`, `BTSkillPicker`, `BTVariablePicker` — load from Dexie, show selected chips, link to CRUD pages.
- `BTErrorBanner` — message + retry.
- `BTSaveBar` — Copy, Download, Save to Library, last-saved badge.
- `BTOutputView` — dispatch by content type:
  - markdown → `RenderView format="markdown"`.
  - mermaid → `RenderView format="mermaid"` (call `registerBuiltinAdapters()` once).
  - json → formatted `<pre>` / JSON viewer.
  - csv → table.
  - sql/text → code block.
- `BTLibrary` — list saved runs, filter by tool, star, open detail, export, delete. Optional “Open in tool” via `?runId=` (later enhancement, not required for v1).

## 11. Implementation phases (ordered)

### Phase 0 — Scaffold and contracts

1. Create `src/modules/bunny-tools/` with `index.ts`, `src/index.ts`, `README.md`, `BTStyle.css`.
2. Define `types/BTTypes.ts` (entities, tool meta, saved run, run context).
3. Define `BTCatalog.tools.ts` with all 12 metadata entries.
4. Define `BTShell.config.ts` (theme + nav sections).

### Phase 1 — Persistence and AI runtime

1. Implement `BTRepository.ts`.
2. Implement `BTDatabase.ts` + `BTMigration.ts` (app DB).
3. Implement `BTDataDatabase.ts` + `BTDataMigration.ts` (saved outputs DB).
4. Implement repositories: agents, skills, variables, saved runs, architecture templates, tool preferences.
5. Implement `BTGeneration.Server.ts` (`btGenerateStructured`, `btGenerateText`, `btResolveAiConfig`).
6. Implement `btFunctions.template.ts`, `btFunctions.prompt.ts`, `btFunctions.export.ts`, `btFunctions.image.ts`.
7. Implement `BTAISettings` types/context/component.

### Phase 2 — Shell, routing, catalog

1. Implement `BTShell`, header, sidebar.
2. Implement `src/app/modules/bunny-tools/layout.tsx` with `BTAISettingsProvider` + shell.
3. Add the catalog page and all 12 thin tool route pages.
4. Add settings, agents, skills, variables, library pages.
5. Add the root catalog entry and `ai-tools` category.
6. Extend `src/proxy.ts` and `.env.example` for `/api/bunny-tools/*`.
7. Add the streaming route and OCR route.

### Phase 3 — Shared tool UX

1. Implement `BTToolLayout`, input/output panels, run button, save bar, output view.
2. Implement agent/skill/variable pickers.
3. Implement `BTLibrary` with save/export/delete/star.

### Phase 4 — Agents, Skills, Variables

1. Agents: CRUD UI + `btDraftAgent`.
2. Skills: CRUD UI + `btDraftSkill`.
3. Variables: CRUD UI + `btSuggestVariables`; name validation; secret masking.
4. Add “Draft with AI” / “Suggest” dialogs.

### Phase 5 — First three tools

1. Email: server action, prompt, structured output, save/export.
2. Diagram: `BTDiagramConfig`, `btToMermaid`, Mermaid render, raw/JSON export.
3. Job Posting: structured extraction for all required sections, accordion/tab rendering, save/export.
4. Manual smoke test of the full stack (settings → run → save → library → export).

### Phase 6 — Engineering and analysis tools

1. Architecture: template editor, saved templates, structured generation, chat panel, streaming.
2. Mock Data: field suggestion, record generation, CSV/PgSQL export.
3. OCR: text path, image path, target schema, table output, CSV/JSON export.
4. RoadMap, Mental Model, Doctor, Gamer: schemas, prompts, UI, save/export.
5. Add Doctor disclaimer and red-flag urgency handling.

### Phase 7 — Creative tools

1. BrainStorm: clusters/ideas/wildcards/next experiments.
2. Music & Poem: generate/refine flows, section rendering, change notes.

### Phase 8 — Hardening and documentation

1. Empty/loading/error states for every tool.
2. Input caps and image resizing.
3. Mobile layout and sidebar drawer checks.
4. Error normalization for missing keys, malformed JSON, upstream failures, missing variables.
5. Update module README with routes, DBs, conventions, and env vars.
6. Run validation (Section 12).
7. Optional pure-function tests with `node:test` + `tsx` for `btToMermaid`, `btRenderTemplate`, `btToCsv`, `btToPgSql`.

## 12. Validation

Required:

- `npm run lint`
- `npx tsc --noEmit`
- `npm run build` (run when feasible; may be slow)

Manual checklist:

1. `/modules/bunny-tools` catalog renders all 12 tools with search/filter.
2. Root catalog shows Bunny Tools and links correctly.
3. AI settings save, survive reload, and apply to Email + Diagram.
4. Agent override changes the system prompt behavior on a supported tool.
5. Skill attachment appears in the composed prompt (add a temporary debug/preview view if needed).
6. Variable templating works; missing variable blocks the run and names it; secret values are masked.
7. Email, Diagram, Job Posting run end-to-end and produce usable output.
8. Diagram structured config → Mermaid renders; raw Mermaid copy works; invalid config shows a clean error.
9. Architecture template fields can be added/removed/reordered/saved; chat streams tokens; upstream errors show a red banner.
10. Mock Data produces valid CSV and PostgreSQL `INSERT` SQL.
11. OCR text path and image path both produce records; PDF is rejected with a clear message.
12. RoadMap, Mental Model, Doctor, Gamer, BrainStorm, Music & Poem run and export.
13. **Save to Library** creates exactly one `savedRuns` row in `BunnyToolsDataDB`; reload shows it; star/export/delete work.
14. No writes occur to other modules' Dexie databases.
15. Mobile: sidebar drawer opens/closes; tool layout stacks.
16. Token guard: with `NEXT_PUBLIC_BUNNY_TOOLS_API_TOKEN` set, a request without `x-bunny-tools-token` returns 403.

## 13. Failure modes and mitigations

| Failure | Mitigation |
|---|---|
| Missing provider API key | Surface a clean “provider not configured” error; never crash the page |
| Malformed model JSON | `doChatStructuredFallback` repair/retry; if still invalid, show retry with the raw error |
| Missing template variables | Block the run; list the missing names next to the run button |
| Streaming upstream error | Peek the first stream parts and return non-200 JSON before streaming (BS pattern) |
| IndexedDB unavailable/private mode | Catch errors; show a non-persistent warning; disable Save with an explanation |
| Oversized input/images | Enforce caps; resize images client-side; show limits in the UI |
| Sensitive Doctor data | Local-only, explicit disclaimer, no server persistence, save optional |
| Secret variables | Mask in UI; local-only storage; never log values |
| Cross-DB inconsistency | Keep a strict boundary: app config in `BunnyToolsDB`, saved outputs in `BunnyToolsDataDB` |

## 14. Risks

- **Scope:** 12 tools is large. The shared contract, runtime, UX primitives, and phases are designed to prevent copy-paste drift.
- **Model variability:** Structured schemas and normalization are required; do not trust raw model output.
- **Two DBs:** Adds a boundary to maintain. Keep read/write helpers explicit per DB.
- **Next.js 16:** Route handlers/layouts may differ from older conventions. Consult `node_modules/next/dist/docs/` before implementation.
- **Cross-module coupling:** Reuse `helix`/`render`/`phaze` only; do not import `bunny-dev`/`bunny-studio` feature modules.
- **Security:** API token is `NEXT_PUBLIC_*` by design (same as Bunny Studio). It is a defense-in-depth guard, not authentication. The app remains local-first/single-user.

## 15. Out of scope (v1)

- PDF parsing/OCR.
- Audio/TTS generation in Music & Poem.
- Multi-user auth, cloud sync, server-side persistence.
- Auto-save or automatic run history.
- Chat panels outside Architecture Builder.
- Agent tool-calling/function execution (agents are prompt personas only).
- Automated browser tests (no test framework in the repo).
- i18n.

## 16. Acceptance criteria

- All 12 explicit tool routes exist and run.
- The shell, sidebar, catalog, and root catalog entry work.
- Universal AI settings apply to every tool; agent overrides work where supported.
- Agents, Skills, and Variables have full CRUD and AI-assisted authoring.
- Variables render into prompts; missing variables block runs.
- Explicit Save writes only to `BunnyToolsDataDB`; Library can list, open, export, star, and delete.
- Diagram outputs structured config, translates to Mermaid, and renders.
- Architecture supports template fields, saved templates, generated output, and streaming chat.
- OCR supports text and images; PDFs are rejected.
- `npm run lint` and `npx tsc --noEmit` pass.
- No regressions in existing modules and no writes to their databases.

## 17. Open questions (non-blocking, defaults chosen)

| Question | Default |
|---|---|
| Visual theme | Honey/amber + charcoal |
| Root catalog category | Add `ai-tools` |
| Library “Open in tool” | Not required; detail + export only |
| Chat transcripts saved? | No; ephemeral, architecture result only |
| Music & Poem audio | No |
| OCR PDFs | No |
| Doctor chat | No in v1; structured only |
| Agent tool execution | No; prompt personas only |
