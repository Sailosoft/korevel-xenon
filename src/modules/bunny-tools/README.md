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
| `BunnyToolsDB` | `aiSettings`, `advancedSettings`, `agents`, `skills`, `variables`, `architectureTemplates`, `toolPreferences` | App configuration |
| `BunnyToolsDataDB` | `savedRuns` | Explicitly saved tool outputs only |

### Deliberate deviations from the plan draft

1. **AI settings shape.** The `aiSettings` row keeps exactly the
   `HelixAISettings` shape (`key` / `provider` / `model`) because Helix's
   `HelixAIProviderSelector` persists with a full-row `put()`. Storing
   `temperature` on that same row would be silently wiped on every provider
   change, so `temperature` lives on a separate `advancedSettings` row.

2. **`starred` is numeric.** IndexedDB cannot use booleans as keys, so
   `BTSavedRun.starred` is `0 | 1` and safe to index. `tags` is unindexed.

## Tool catalog (12 tools)

| # | Tool | Route | Mode |
|---|---|---|---|
| 1 | Email | `/modules/bunny-tools/email` | structured |
| 2 | Diagram | `/modules/bunny-tools/diagram` | structured |
| 3 | Job Posting | `/modules/bunny-tools/job-posting` | structured |
| 4 | Architecture | `/modules/bunny-tools/architecture` | structured + chat |
| 5 | Mock Data | `/modules/bunny-tools/mock-data` | structured |
| 6 | OCR | `/modules/bunny-tools/ocr` | structured |
| 7 | BrainStorm | `/modules/bunny-tools/brainstorm` | structured |
| 8 | RoadMap | `/modules/bunny-tools/roadmap` | structured |
| 9 | Music & Poem | `/modules/bunny-tools/music-poem` | text |
| 10 | Mental Model | `/modules/bunny-tools/mental-model` | structured |
| 11 | Doctor | `/modules/bunny-tools/doctor` | structured |
| 12 | Gamer | `/modules/bunny-tools/gamer` | structured |

## Routes

```
/modules/bunny-tools                      internal catalog
/modules/bunny-tools/ai-settings          universal provider/model
/modules/bunny-tools/agents               agent CRUD + AI drafting
/modules/bunny-tools/skills               skill CRUD + AI drafting
/modules/bunny-tools/variables            variable CRUD + AI suggestions
/modules/bunny-tools/library              saved outputs
/modules/bunny-tools/<tool>               one route per tool (see table)
```

## What is implemented

- Dedicated `BTShell` (honey/amber + charcoal) with collapsible sidebar
  sections persisted in `localStorage`, a live provider/model badge, and a
  mobile drawer.
- Internal catalog with search, category filters, and mode/support badges.
  The root catalog registers Bunny Tools under a new `ai-tools` category.
- Universal AI settings (`aiSettings` + `advancedSettings`) read reactively by
  every tool; agents can override provider/model.
- Full CRUD for agents, skills, and variables. Agent drafting, skill drafting,
  and variable suggestions all run through Helix server actions.
- All 12 tools: structured/text generation through Helix, explicit
  Copy/Download/Save actions, and per-tool limits from `BT_LIMITS`.
- Diagram builds a typed config and translates it to Mermaid via
  `btToMermaid()`.
- Architecture supports editable/reorderable template fields, saved field
  templates, structured generation, and an ephemeral streaming refinement chat.
- Mock Data suggests fields and emits CSV or PostgreSQL `INSERT` statements.
- OCR accepts pasted text, `.txt`/`.md` files, and up to 5 images (PDF rejected).
- Saved outputs live only in `BunnyToolsDataDB`; the Library can search, filter,
  star, export, open, and delete runs.

## API routes

```
POST /api/bunny-tools/chat/stream         Architecture chat (streaming)
POST /api/bunny-tools/ocr/extract         image → structured records
```

Both routes re-validate `x-bunny-tools-token` and rely on `src/proxy.ts` for
the same-origin check.

## Environment variables

`NEXT_PUBLIC_BUNNY_TOOLS_API_TOKEN` is inlined at build time (same pattern as
Bunny Studio). It is sent by the client as the `x-bunny-tools-token` header and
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

PDF parsing/OCR, audio/TTS, multi-user auth, cloud sync, server-side
persistence, auto-save/history, chat panels outside Architecture Builder, agent
tool-calling, automated browser tests, i18n.
