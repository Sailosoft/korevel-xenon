# Bunny Tools (`bunny-tools`)

AI-assisted generation tools with their own shell, routing, catalog, and
local-first persistence. Each tool takes user input, calls a Helix-backed AI
model, and returns a structured or text result that can be reviewed, exported,
and explicitly saved.

## Boundaries

- Client components read/write Dexie only. Server actions never touch IndexedDB.
- The client resolves agents, skills, and variables from Dexie and passes
  serializable snapshots (`BTRunContext`) to server actions.
- Shared AI calls go through Helix (`HelixAIService` + `HelixAISchemaService`),
  mirroring `bunny-dev`'s `BDGeneration.Server.ts`.
- Do **not** import feature code from `bunny-dev` or `bunny-studio`. Reuse only
  shared infrastructure: `helix`, `render`, `phaze`/Dexie, `uuid`, `zod`,
  `handlebars`.
- All AI keys stay server-side (`HELIX_AI_PROVIDERS`). The client only sends
  provider/model identifiers.

## Naming conventions

| Kind | Convention | Example |
|---|---|---|
| Files | `BT{FileName}.ts` / `.tsx` | `BTRepository.ts` |
| Classes / components | `BT...` | `BTShell`, `BTEmailComponent` |
| Hooks | `useBT...` | `useBTAISettings` |
| Objects / functions | `bt...` | `btDB`, `btDataDB`, `btToMermaid` |
| Server actions | `*.Server.ts` | `BTGeneration.Server.ts` |

## Layout

```
src/modules/bunny-tools/
  index.ts                        module barrel
  README.md
  BTStyle.css                     theme tokens (honey/amber + charcoal)
  src/
    index.ts                      public barrel
    types/BTTypes.ts              domain + tool metadata contracts
    modules/
      shell/                      BTShell config + components
      catalog/                    BTCatalog.tools.ts metadata registry
      settings/                   AI settings types/context/component
      voice/                      voice settings + reusable text-to-speech utilities/controls
      agents/                     agent types/repo/server/UI
      skills/                     skill types/repo/server/UI
      variables/                  variable types/repo/server/UI
      library/                    saved-run library
      generation/                 BTGeneration.Server.ts + shared types
      shared/                     tool layout, pickers, save bar, output view
      tools/                      12 explicit tool folders
```

## Databases

Two Dexie databases, deliberately separate:

| Database | Tables | Purpose |
|---|---|---|
| `BunnyToolsDB` | `aiSettings`, `advancedSettings`, `voiceSettings`, `agents`, `skills`, `variables`, `architectureTemplates`, `toolPreferences`, `uiPreferences` | App configuration |
| `BunnyToolsDataDB` | `savedRuns`, `decisions`, `patients`, `healthRecords`, `consultations` | Explicitly saved user content and local health records |

`uiPreferences` (schema v2) is a singleton row holding `favoriteToolIds`. It is
kept off `advancedSettings` because the temperature write fully replaces that
row. `voiceSettings` (schema v3) is a singleton row holding the selected browser
voice URI, rate, pitch, and starred voice URIs for bunny-tools read-aloud.

Health records are additive schema v3. Every health record and consultation is
scoped by `patientId`; deleting a patient cascades through the chart. These rows
never leave the browser unless the user generates a consultation, which sends
the selected text to the configured AI provider.

### Deliberate deviations from the plan draft

1. **AI settings shape.** The `aiSettings` row keeps exactly the
   `HelixAISettings` shape (`key` / `provider` / `model`) because Helix's
   `HelixAIProviderSelector` persists with a full-row `put()`. Storing
   `temperature` on that same row would be silently wiped on every provider
   change, so `temperature` lives on a separate `advancedSettings` row.

2. **`starred` is numeric.** IndexedDB cannot use booleans as keys, so
   `BTSavedRun.starred` is `0 | 1` and safe to index. `tags` is unindexed.

## Tool catalog (21 tools)

| # | Tool | Route | Mode |
|---|---|---|---|
| 1 | Email | `/modules/bunny-tools/email` | structured |
| 2 | Diagram | `/modules/bunny-tools/diagram` | structured |
| 3 | Job Posting | `/modules/bunny-tools/job-posting` | structured (paste/upload/URL scrape) |
| 4 | Architecture | `/modules/bunny-tools/architecture` | structured + floating refinement + versions |
| 5 | Mock Data | `/modules/bunny-tools/mock-data` | structured |
| 6 | OCR | `/modules/bunny-tools/ocr` | structured |
| 7 | BrainStorm | `/modules/bunny-tools/brainstorm` | structured (slider, modes, follow-ups) |
| 8 | RoadMap | `/modules/bunny-tools/roadmap` | structured |
| 9 | Music & Poem | `/modules/bunny-tools/music-poem` | text |
| 10 | Mental Model | `/modules/bunny-tools/mental-model` | structured |
| 11 | Doctor | `/modules/bunny-tools/doctor` | structured |
| 12 | Gamer | `/modules/bunny-tools/gamer` | structured (Gemini prompt link) |
| 13 | Article | `/modules/bunny-tools/article` | structured |
| 14 | WorldBuilder | `/modules/bunny-tools/world-builder` | structured + canvas map |
| 15 | Extractor | `/modules/bunny-tools/extractor` | structured (mode registry) |
| 16 | Task Builder | `/modules/bunny-tools/task-builder` | structured |
| 17 | Prompt Refiner | `/modules/bunny-tools/prompt-refiner` | structured + versions |
| 18 | App Editor | `/modules/bunny-tools/app-editor` | structured + sandboxed preview |
| 19 | Regex Generator | `/modules/bunny-tools/regex-generator` | structured + live tester |
| 20 | Meeting Notes | `/modules/bunny-tools/meeting-notes` | structured |
| 21 | Conversation Builder | `/modules/bunny-tools/conversation-builder` | structured |

## Routes

```
/modules/bunny-tools                      internal catalog
/modules/bunny-tools/ai-settings          universal provider/model
/modules/bunny-tools/voice                browser voice settings + preview
/modules/bunny-tools/agents               agent CRUD + AI drafting
/modules/bunny-tools/skills               skill CRUD + AI drafting
/modules/bunny-tools/variables            variable CRUD + AI suggestions
/modules/bunny-tools/library             saved outputs
/modules/bunny-tools/roadmap-content     generated RoadMap habit content
/modules/bunny-tools/doctor               patient charts dashboard
/modules/bunny-tools/doctor/patients/[id] patient chart + EMR records
/modules/bunny-tools/doctor/patients/[id]/consult  new consultation
/modules/bunny-tools/doctor/consultations           all consultations
/modules/bunny-tools/doctor/consultations/[id]      consultation detail
/modules/bunny-tools/<tool>               one route per tool (see table)
```

## What is implemented

- Dedicated `BTShell` (honey/amber + charcoal). Sidebar open/closed state
  persists in `localStorage` (distinct key from collapsed sections); nav clicks
  keep it open on desktop and only dismiss the mobile drawer. Collapsible
  sections persist separately.
- Header brand links to the internal catalog, plus a live provider/model
  dropdown (writes through `saveAISettings`) and a favorites star dropdown.
- Internal catalog with search, category filters, per-card favorite stars, and
  mode/support badges. The root catalog registers Bunny Tools under a new
  `ai-tools` category.
- Universal AI settings (`aiSettings` + `advancedSettings`) read reactively by
  every tool; agents can override provider/model.
- Voice settings (`voiceSettings`) power browser SpeechSynthesis read-aloud
  scoped to bunny-tools. Configure a voice, star favorites, tune rate/pitch, and
  preview a sample sentence at `/modules/bunny-tools/voice`. Reusable utilities
  strip markdown/AI markers into plain speech, chunk long text, and share one
  global playback controller. Job Posting interview questions have per-question
  play/pause; Music & Poem and Article outputs have read-aloud with stop.
- Full CRUD for agents, skills, and variables. Variables carry an optional
  `type` (`text` / `textarea` / `code`) that selects the editor, including a
  self-contained CodeMirror component. Variables are opt-in: tools start with
  0 selected (`[]`), and only user-selected values are included in a run.
- Each tool's context bar includes a `New {tool}` action that remounts the
  current tool page to start a fresh session without touching global settings
  or saved Library rows.
- All 12 tools: structured/text generation through Helix, explicit
  Copy/Download/Save actions, and per-tool limits from `BT_LIMITS`.
- Redesigned live outputs (reused for saved runs via `BTSavedOutputView`):
  - Email: standard / structured / tone-options modes, optional context,
    plain-text toggle, and refinement re-runs.
  - Music & Poem: length presets or custom words/sentences/sections, stanza
    rendering, inline copy.
  - Job Posting: a normalized `sections[]` layer (`markdown` / `bubble` /
    `list`) over the typed analysis.
  - Architecture: per-field guidance and length, plus section cards and
    trade-off/chip groups.
  - RoadMap: level selector, AI-assist for parameters, interactive phase
    accordion, Google-search skill/resource chips, and a habit explainer modal.
   - Mental Model: weighted decision matrix with live re-ranking, base
     rates, pre-mortem/inversion, a recommendation with kill criteria, a
     red-team streaming chat, a Decision Brief export, and a persisted
     decision journal (review dates + outcomes).
   - BrainStorm and Gamer: custom layouts; Gamer generates 1–5 distinct ideas.
  - OCR: image-first drag-and-drop dropzone with thumbnails and text fallback.
- Diagram builds a typed config and translates it to Mermaid via
  `btToMermaid()`.
- Mock Data suggests fields and emits CSV or PostgreSQL `INSERT` statements.
- OCR accepts pasted text, `.txt`/`.md` files, and up to 5 images (PDF rejected).
- Saved outputs live only in `BunnyToolsDataDB` (`savedRuns`); the Library can
  search, filter, star, export, open, and delete runs. Copy, Download, and
  Save/Update Library sit in the Output header; Markdown exports recursively
  format nested objects/arrays into readable Markdown, and saved-run exports
  use the same formatter.
- Job Posting saves the posting content, background, source mode, and URL with
  each saved run; selecting a saved run reloads those input fields. Reviews
  include an AI-proposed title, and the saved/live output links to the original
  posting in a new tab when a URL is present.
- RoadMap skill/resource searches open an embedded Google iframe modal with an
  open-in-new-tab fallback. Generated habit explanations are stored on the
  roadmap output, shown by a generated icon and counter, and auto-save/update
  the roadmap in Library; `/modules/bunny-tools/roadmap-content` lists all
  generated habit explanations.
- Brainstorm theme clusters always receive a non-empty theme fallback. Cluster
  ideas and wildcards can be expanded into 300–500 word Markdown explainers
  that are saved with the brainstorm output.
- App Editor previews can open in a large modal and download as a standalone
  HTML file; Prompt Refiner includes a Prompt Studio that runs initial, refined,
  and custom prompt variants against one test input and compares their outputs.
- The Mental Model decision journal lives in `BunnyToolsDataDB` (`decisions`)
  and is written only through `modules/library/BTDecision.Repository.ts`.
- Doctor is a local health workspace: separate patient charts, EMR-style records
  (conditions, medications, allergies, immunizations, vitals, labs, procedures,
  family history, notes, documents), and saved consultations. Chart and
  consultation rows live in `patients`, `healthRecords`, and `consultations`.
  AI prompts are de-identified by default, selected records only, and gated by a
  consent modal. Consultation findings expose keyword chips that open a Google
  iframe search modal with trusted-source fallbacks.
- Each tool's context bar (Agent / Variables / Skills) has a Saved dropdown that
  lists that tool's saved runs. Selecting one replaces the Output pane with the
  tool's own custom layout (with Export / Delete / Back to current actions)
  without navigating to the Library route.

Shared helpers: `BTStructuredView` (`BTSectionList` / `BTInlineCopyButton`),
`btGoogleSearchUrl`, and `btGoogleEmbedSearchUrl`. `BTOutputSection` content
convention: `bubble`/`list` hold newline-separated items, `json` holds
`JSON.stringify`, `markdown` holds markdown.

## API routes

```
POST /api/bunny-tools/chat/stream         Architecture chat (streaming)
POST /api/bunny-tools/ocr/extract         image → structured records
POST /api/bunny-tools/job-posting/scrape  allowlisted Indeed PH / JobStreet PH job URL fetch
```

Both routes re-validate `x-bunny-tools-token` and rely on `src/proxy.ts` for
the same-origin check.

## Environment variables

`NEXT_PUBLIC_BUNNY_STUDIO_API_TOKEN` (shared with Bunny Studio) is inlined at
build time. It is sent by the client as the `x-bunny-tools-token` header and
validated by `src/proxy.ts` for `/api/bunny-tools/*`. Because it is
`NEXT_PUBLIC_*`, it must be present as a Docker build arg — see `Dockerfile`,
`docker-compose.yml`, and `.env.example`.

This token is a **defense-in-depth guard, not authentication**. The app remains
local-first and single-user.

## Validation

```
npm run lint
npx tsc --noEmit
npm run build
```

## Out of scope (v1)

PDF parsing/OCR, server-side/cloud TTS, multi-user auth, cloud sync,
server-side persistence, auto-save/history, chat panels outside Architecture
Builder, agent tool-calling, automated browser tests, i18n.
