# Bunny Ideas — Batch 2 (BunnyTools AI Assistants)

30 AI assistant module ideas for the new **BunnyTools** suite (`src/modules/bunny-tools`,
prefix `BT` / `bt.*`). Each assistant follows the standard Bunny module layout
(`entity / repository / prompt / server / module / component / index`) and reuses the
existing platform: Helix AI (`container.resolve("ai")`, `ai.doChat`), `bunny-ai/settings`
active AI config, BunnyFlow pipelines, BunnyStudio agents/instructions, Render adapters
for export, BunnyDev specs/schema, and BunnyCase personas.

## Content & Communication
- **BunnyRepurpose:** one article/transcript → thread, LinkedIn post, newsletter, short-video script. One `generate` header action per format, variants entity.
- **BunnySEO:** keyword/topic → SERP brief, outline, meta title/description, draft. Reuses `bui.outline` + `bui.topic` prompts, score column.
- **BunnyVoiceAuditor:** draft copy + brand profile → compliance score, violations, rewrite. Uses `author-skills` as the voice/skill source.
- **BunnySequence:** campaign brief → 3–7 email nurture sequence with timing. One entity per email; BunnyFlow orders the sequence.
- **BunnyProposal:** RFP document → compliance matrix + drafted sections. Upload + RAG over company docs; export via Render.

## Developer Assistants
- **BunnyArchitect:** plain-language requirement → `BunnyConfig`, entity fields, relations. Compiles into BunnyDev specs/schema-builder, Prisma export.
- **BunnyRepoGuide:** question about the codebase → answer with file/line citations. RAG over `src/modules/**` and docs.
- **BunnyReviewBot:** git diff → risk summary, per-file comments, missing tests. Read-only; diff via upload or `gh`.
- **BunnyTestGen:** entity + server action → unit/integration test cases. Outputs file blocks; Bun/Vitest templates.
- **BunnyTriage:** error log/stack trace → repro steps, root-cause hypotheses, fix plan. BunnyFlow pipeline: triage → hypothesize → patch plan.
- **BunnyMigrate:** schema diff → migration steps, data backfill, rollback plan. Ties into `bunny-dev/BDMigration.ts`.
- **BunnyContract:** feature description → OpenAPI spec + TS types + Zod schemas. Reuses `BunnyZodAdapter` conventions.

## Data & Documents
- **BunnySheet:** CSV/XLSX upload → insights, pivot suggestions, chart data. Dataset entity; export via `RenderAdapter.Csv/Json`.
- **BunnyQuery:** natural-language question + schema → SQL, explanation, optimization notes. Schema from BunnyDev domain types.
- **BunnySteward:** dataset profile → null/dupe/outlier report + suggested constraints. Emits `catalogs` constraint/dictionary entries.
- **BunnyClerk:** invoice/contract/ID document → structured JSON entity. Upload → schema-validated JSON → repository create.

## Workflow & Productivity
- **BunnyMinutes:** meeting transcript → summary, decisions, owners, due dates. Pushes tasks to BunnyDev project-management boards.
- **BunnyInbox:** email batch → priority, labels, draft replies. Batch entity; human-approve before sending.
- **BunnyRunbook:** process notes → SOP, checklist, roles/RACI. Markdown output via Render adapters.
- **BunnyPlanner:** goal → BunnyFlow workflow definition (steps/jobs/agents). Targets `BFlowWorkflow.GenerateSteps/GenerateJobs` directly.
- **BunnySynthesis:** multiple sources → evidence table, themes, citations. Source + claim entities; dedupe by URL/hash.

## Learning & Knowledge
- **BunnyTutor:** topic → adaptive lesson, probing questions, mastery checks. Builds on `bunny-ai/topics` + `outlines`.
- **BunnyCards:** study material → Q/A pairs, flashcards, review schedule. Card entity with FSRS/interval field.
- **BunnyRoleplay:** scenario → persona, rubric, live coaching feedback. Reuses BunnyCase trainer/hot-seat/persona patterns.

## Media & Voice
- **BunnyStoryboard:** idea/transcript → video script, shot list, B-roll notes. Feeds `bunny-studio/video-generator`.
- **BunnyDub:** script → locale variants, tone direction, SSML chunks. Feeds `bunny-studio/speech-generator`.

## Business Operations
- **BunnyDesk:** support ticket → KB article, reply macro, escalation flag. KB entity; links to BunnyStudio transcripts.
- **BunnyClause:** contract → clause extraction, risk score, redline suggestions. Clause entity; "not legal advice" disclaimer.

## Platform / Meta
- **BunnyJudge:** prompt + generation pair → rubric scores, failure reasons. `btEvalRun` entity; regression checks across every BunnyTools assistant.
- **BunnyForge:** goal description → agent config, system prompt, tools, skills. Writes into BunnyStudio `agents` + `instructions`.

## Shared Kit Worth Building Once
- **`bt.ai.action` registry:** id, label, icon, input fields, prompt key, output schema — every assistant registers one action instead of bespoke dialogs (mirrors `bui.topic.module.ts` header actions).
- **`bt.prompt` engine:** Handlebars templates + generation-type entries, like `bui.topic.prompt.ts` but generic.
- **`bt.structured-output`:** safe JSON extraction/validation — generalizes `parseTopicJson` with Zod.
- **`bt.run` entity:** input, prompt version, model, tokens, cost, latency, status, output — one audit trail for all 30 assistants.
- **`bt.flow`:** optional BunnyFlow bridge for multi-step assistants (research, triage, proposals).
- **`bt.rag`:** ingestion + chunk store for the document/repo/research assistants.
- **`bt.eval`:** rubric runner (BunnyJudge) so every module is regression-tested from day one.

## Build First (highest reuse of existing infra)
1. **BunnyRepurpose** — simplest prompt → server action → entity loop; validates the generator pattern.
2. **BunnyArchitect** — uniquely valuable because it speaks Bunny itself and feeds BunnyDev.
3. **BunnyPlanner** — turns BunnyTools into a control surface for BunnyFlow.
4. **BunnyMinutes** — connects BunnyStudio transcripts to BunnyDev tasks.
5. **BunnyClerk** — proves upload + structured output + validation.
6. **BunnyJudge** — without it, the other 29 assistants have no quality gate.

## Conventions
- `BT` prefix for components/classes, `bt.` for object names (e.g. `class BTRepurpose`, `const btRepurpose`).
- One folder per assistant: `src/modules/bunny-tools/src/modules/{assistant}/` with `bt.{name}.entity.ts`, `.repository.ts`, `.prompt.ts`, `.server.ts`, `.module.ts`, `.component.tsx`, `index.ts`.
- Documentation per module under `src/modules/bunny-tools/docs/` like the other suites.
