// ---------------------------------------------------------------------------
// CatalogReleases.Dictionary.ts
// Data-only changelog for the catalog. Add a new entry every time you make
// changes to the app — keep this file for dictionary data only.
// ---------------------------------------------------------------------------
import { CatalogApp, type CatalogRelease } from "./CatalogReleases.Interface";

export const catalogReleases: CatalogRelease[] = [
  {
    version: "v6.1.0",
    title: "Version 6.1.0: Nine New Bunny Tools Generators, Output Refinement Versions & Read-Aloud Voice",
    content: [
      "BunnyTools: Expanded the catalog from 12 to 21 tools with Article, World Builder, Extractor, Task Builder, Prompt Refiner, App Editor, Regex Generator, Meeting Notes, and Conversation Builder — each with its own route, prompt, server action, output renderer, shell nav entry, and saved-run view.",
      "BunnyTools: Added retained output versions on saved runs (BTRunVersion, currentVersionId) with version switching in the shared saved-output view, re-save support in the save bar, library update/append helpers, and a shared BTModal.",
      "BunnyTools: Architecture gained built-in templates, a field-order modal, and a floating refinement bubble that retains output versions; BrainStorm gained modes, a slider, and follow-up actions; Diagram gained complexity and per-process splitting; Doctor gained non-diagnostic question answering and possible conditions; Gamer emits a Gemini deep-link prompt.",
      "BunnyTools: Job Posting can scrape allowlisted Indeed PH and JobStreet PH URLs through a new API route (using the SEEK GraphQL jobDetails API via curl when Cloudflare rejects Node's TLS fingerprint), generates on-demand interview questions per easy/intermediate/hard difficulty tab with answer tips persisted via re-save, and hands results to Article via a read-only readmode payload.",
      "BunnyTools: Added browser text-to-speech voice settings at /modules/bunny-tools/voice — a voiceSettings singleton (BTDatabase schema v3) for the selected SpeechSynthesis voice, rate, pitch, and favorites — plus shared speech utilities that strip markdown and AI markers, chunk long text, and drive one global playback controller.",
      "BunnyTools: Article and Music & Poem outputs gained a stop-capable read-aloud header button, Job Posting interview questions gained per-question play/pause controls via BTSectionList custom actions, and the shared structured view was updated to support them."
    ],
    apps: [
      CatalogApp.BunnyTools,
      CatalogApp.Catalog
    ],
    dates: [
      "2026-12-15",
      "2026-12-16"
    ]
  },
  {
    version: "v6.0.1",
    title: "Version 6.0.1: Doctor Health Workspace & Mental Model Decision Journal",
    content: [
      "BunnyTools: Rebuilt Doctor into a local health workspace with separate patient charts, an EMR-style record set (conditions, medications, allergies, immunizations, vitals, labs, procedures, family history, notes, and documents), and saved consultations.",
      "BunnyTools: Added a consent-gated, de-identified AI consultation flow that sends only the selected records to the provider, plus keyword findings chips that open a Google search modal with trusted-source fallbacks.",
      "BunnyTools: Added patients, healthRecords, and consultations tables to BunnyToolsDataDB (schema v3, additive); records are scoped by patientId and cascade when a patient is deleted.",
      "BunnyTools: Reworked Mental Model into a decision workspace — a weighted criterion matrix with live re-ranking, base rates, pre-mortem/inversion, a recommendation with kill criteria, a red-team streaming chat, and a Decision Brief export.",
      "BunnyTools: Added a persisted decision journal (decisions table, schema v2 via BTDecision.Repository) tracking review dates and outcomes.",
      "BunnyTools: Replaced the per-tool saved-outputs dropdown with a searchable BTSavedOutputsModal and registered Mental Model in the shared SavedOutputView.",
      "BunnyTools: Added exact/prefix sidebar active matching for the new Health navigation section (Patients, Consultations) and documented the new schema and routes."
    ],
    apps: [
      CatalogApp.BunnyTools,
      CatalogApp.Catalog
    ],
    dates: [
      "2026-12-12"
    ]
  },
  {
    version: "v6.0.0",
    title: "Version 6.0.0: Bunny Tools — 12 AI Generators with Agents, Skills, Variables & a Saved Library",
    content: [
      "BunnyTools: Added a new AI-assisted generation module at /modules/bunny-tools with its own honey/amber shell, persistent sidebar, header provider/model selector, favorites, and an internal tool catalog.",
      "BunnyTools: Shipped 12 tools — Email, Diagram, Job Posting, Architecture, Mock Data, OCR, BrainStorm, RoadMap, Music & Poem, Mental Model, Doctor and Gamer — each backed by Helix generation with copy, download, and explicit save actions.",
      "BunnyTools: Added reusable Agents, Skills, and Variables with full CRUD and AI drafting; variables support text, multiline, and CodeMirror code editors and are opt-in per run.",
      "BunnyTools: Tools now return structured JSON rendered through per-tool custom layouts and a shared structured view, and saved runs reuse the same output views.",
      "BunnyTools: Added a saved-output Library plus inline Saved menus in each tool's context bar, with search, filter, star, export, open, and delete.",
      "BunnyTools: Added tool favorites persisted in uiPreferences (schema v2) with per-card stars and a header dropdown; the sidebar now persists its open state and only dismisses on mobile navigation.",
      "BunnyTools: Added Architecture streaming chat and OCR image extraction API routes, guarded by the shared Bunny token and the same-origin proxy.",
      "BunnyTools: Unified the API token with NEXT_PUBLIC_BUNNY_STUDIO_API_TOKEN (x-bunny-tools-token header) and extended src/proxy.ts to cover /api/bunny-tools/*.",
      "Helix: JSON repair now escapes raw control characters and salvages truncated JSON documents (e.g. output-token cut-off) by closing open strings and containers and trimming to structural boundaries; parse errors report both the head and tail of the response.",
      "Render: Mermaid rendering is serialized through a single queue and renders directly instead of pre-parsing, fixing intermittent \"Invalid Mermaid diagram definition\" failures caused by shared parser state.",
      "Catalog: Added the AI Tools category and a Bunny Tools card linking to the new module.",
      "System: next.config.ts supports a NEXT_DIST_DIR override for isolated builds."
    ],
    apps: [
      CatalogApp.BunnyTools,
      CatalogApp.Catalog
    ],
    dates: [
      "2026-12-07",
      "2026-12-11"
    ]
  },
  {
    version: "v5.3.1",
    title: "Version 5.3.1: Spec Patch Engine, Diagram PNG Export, Mobile Speech & Helix Updates",
    content: [
      "BunnyDeveloper: Specs AI generation and the Document Assist refine wizard now return patch operations — set meta, update/insert/delete/replace sections, and anchored content replacement — applied only to the referenced regions instead of rewriting the whole document.",
      "BunnyDeveloper: Added a patch review view that lists each operation and renders a unified before/after document diff, plus a session-scoped handoff so staged patches survive navigation from the spec group to the document page and can be saved or discarded there.",
      "BunnyDeveloper: Introduced a shared anchored-region text patch engine (start/end patterns, whitespace-tolerant matching, sequential application) and reused it for file-management AI patches.",
      "BunnyDeveloper: Generation panels now accept custom applied toasts and review descriptions; Specs stages AI changes as pending patches with explicit save or discard.",
      "BunnyDeveloper: Schema Builder columns can be reordered by drag and drop with before/after insertion indicators.",
      "BunnyDeveloper: Diagram Builder and the Schema ERD now export PNG images (2× scale, white background, capped at 8192 px) alongside Mermaid, Markdown, and SVG.",
      "BunnyBook: Reworked chapter text-to-speech for mobile — markdown stripping, sentence-sized chunking, installed English voice selection, engine unlock, resume watchdog, start/error hints, and chunk progress — in both the reader and the GitHub HTML export.",
      "Bunny(1st): Book Builder now enables \"generate all chapters\" by default for new and reset books.",
      "Catalog: Fixed the Releases page collapse animation with CSS grid rows and added aria-expanded and inert handling.",
      "Helix: Local Ollama base URL is configurable via OLLAMA_LOCAL_BASE_URL (Docker defaults to host.docker.internal), added gemma3:4b, and refreshed the Ollama Cloud model list.",
      "System: Upgraded MDXEditor from 3.55 to 4.3.4, added @tailwindcss/typography, and introduced a lazily loaded markdown editor surface shared by Bunny and Bunny Legacy, with link, table, and code-block toolbars in the legacy editor."
    ],
    apps: [
      CatalogApp.BunnyDeveloper,
      CatalogApp.BunnyBook,
      CatalogApp.BunnyBookBuilder,
      CatalogApp.Catalog
    ],
    dates: [
      "2026-10-27",
      "2026-10-30",
      "2026-11-12"
    ]
  },
  {
    version: "v5.3.0",
    title: "Version 5.3.0: App Builder VSCode Redesign, Specs & Docs, Schema & Board Upgrades",
    content: [
      "BunnyDeveloper: Redesigned the App Builder into a VSCode-style workspace with a title bar (File/Edit/View menus), collapsible Resources explorer sidebar, tabbed editors, status bar and a project-level Full view / App shell layout switch.",
      "BunnyDeveloper: Added App Builder AI assistants — Design AI (app meta, brand, theme, resources), Resource AI (meta, form, table, connections) and Record AI (seed records with relation and select options).",
      "BunnyDeveloper: Added first-class app connections (one-to-one, one-to-many, many-to-many) derivable from schema relations, form behaviors (Save & close / Save & view record) and incremental, UUID or manual id rules.",
      "BunnyDeveloper: Added schema-driven field and column filling, a field select, a property picker and a form filler for building app resources from the attached schema group.",
      "BunnyDeveloper: Added a standalone SPA shell — apps now open in a new browser tab with a themed header, responsive sidebar, sticky tables and record counts.",
      "BunnyDeveloper: Renamed Architecture to Specs and Outline to Docs, both rebuilt with grouped list to detail routes, a single/sectioned document mode, a create modal and a dedicated sections editor.",
      "BunnyDeveloper: Added an AI Document Assist refine wizard to Specs with per-type suggestions, four-option questions, multi-turn refinement and a side-by-side variant comparison.",
      "BunnyDeveloper: Added drag-and-drop topic reordering, inline doc metadata editing and a table-of-contents markdown export to Docs.",
      "BunnyDeveloper: Added a schema documentation view, a real index editor and an add-relation-column shortcut to the Schema Builder, and scoped Prisma exports to the active group.",
      "BunnyDeveloper: Added board templates and a board creation dialog, a grouped list view, board-scoped task keys, select custom fields and configurable card chips to Project Management.",
      "BunnyDeveloper: Added an interactive diagram canvas with fit-to-viewport zoom and grab-to-pan, plus single and batch AI diagram generation with enforced diagram counts.",
      "BunnyDeveloper: Added an AI Assistant for files that proposes anchor-based patches and previews them in a unified diff before applying.",
      "BunnyDeveloper: Added shared sortable list, diff view and diagram canvas components, and reworked the theme tokens so an app's primary color themes its header, buttons and badges.",
      "LemonCoder: Rewrote the SEARCH/REPLACE edit engine with an anchor-matching strategy and made ambiguous edits a hard error instead of silently applying the last match.",
      "LemonCoder: Shared the edit output rules between the Code and Agent prompts and cut output tokens by returning edits instead of restating whole files; stashed files are capped at 20,000 characters.",
      "LemonCoder: Fixed the save chat flow — switching to chat saves a dirty buffer first, switching to files no longer discards unsaved edits, and failed saves now surface a toast.",
      "BunnyBook: Added an author select field with inline create-and-select, simplified settings to a Helix-backed Preferences page, and reset chapter scroll position in the reader modal.",
      "System: Added the react-aria-components dependency, clean and build:fresh scripts, and Dexie migrations for the Specs/Docs rename and board keys.",
    ],
    apps: [
      CatalogApp.BunnyDeveloper,
      CatalogApp.LemonCoder,
      CatalogApp.BunnyBook,
      CatalogApp.Catalog
    ],
    dates: [
      "2026-10-09",
      "2026-10-12",
      "2026-10-13",
      "2026-10-16",
      "2026-10-17",
      "2026-10-21"
    ]
  },
  {
    version: "v5.2.0",
    title: "Version 5.2.0: BunnyBook Outlines & Topics, BunnyDeveloper Grouped Pages, Shell Redesign, and AI Generation Modes",
    content: [
      "BunnyBook: Added the Outlines module with 11 generation types, 7 generation modes, AI structure generation, batch item writing with a 3-wide parallel pool, and a guided Refine wizard (critique, merge, and iterative refine).",
      "BunnyBook: Added the Topics module — reusable, AI-generatable topics that can seed any number of outlines.",
      "BunnyBook: Added inline outline detail editing (title, type/mode, topic, author, item limits, instruction, summary) and HTML export reusing the Books export engine.",
      "BunnyBook: Deleting a book or outline now cascades and removes its chapters/items.",
      "BunnyBook: Added Outlines to the dashboard stats and the Outlines/Topics navigation; the Books list now excludes outlines.",
      "BunnyDeveloper: Split Schema, App Builder, API Design, Diagram, and Architecture into grouped list → detail pages, adding Diagram Groups (three levels) and Architecture Groups.",
      "BunnyDeveloper: Redesigned the shell with a dark dotted sidebar and a blue gradient header.",
      "BunnyDeveloper: Unified AI generation across all builders with create, append, update, and replace modes plus a target selector.",
      "Helix: Added doChatWithHistory for multi-turn chat completions and refreshed the DeepInfra model list.",
      "System: Pinned the Docker base image and expanded the Docker workflow documentation.",
    ],
    apps: [
      CatalogApp.BunnyBook,
      CatalogApp.BunnyDeveloper
    ],
    dates: [
      "2026-10-06",
      "2026-10-07",
      "2026-10-08"
    ]
  },
  {
    version: "v5.1.0",
    title: "Version 5.1.0",
    content: [
      "BunnyStudio: Improve Image Library and Download Mechanism",
      "BunnyBook: Added and Remove New Export HTML Template",
      "BunnyBook: Improve rendering and export markdown content",
      "BunnyBook: Fix manual numbering of chapter",
      "Add Docker Support"
    ],
    apps: [
      CatalogApp.BunnyStudio,
      CatalogApp.BunnyBook
    ],
    dates: [
      "2026-10-06"
    ]
  },
  {
    version: "v5.0.0",
    title: "Version 5.0.0: Bunny Developer Launch — Local-First Workspace for Schemas, Apps, APIs, Diagrams, Files, and Projects",
    content: [
      "Bunny Developer: Launched the new Bunny Developer module — a local-first (Dexie) developer decision workspace with project management, module shell, shared BD component kit, AI settings, and Helix-backed server actions.",
      "Bunny Developer: Added the Schema Builder with model/property/relation editing, schema groups, Prisma export, and a read-only Mermaid ERD viewer with zoom/pan and SVG/PNG/Mermaid export.",
      "Bunny Developer: Added the App Builder with Filament-style resources, forms, tables, relation manager (one-to-one, one-to-many, many-to-many attach/detach/reorder), and a standalone render route that runs generated CRUD apps.",
      "Bunny Developer: Added API Design with document and Postman-like mock layouts, API groups, faker-powered response mocking, AI generation, and HTML export.",
      "Bunny Developer: Added the Diagram Builder with type-specific node/edge editors, locked diagram types, raw Mermaid source override, live preview, AI generation, and .mmd/.md/.svg export.",
      "Bunny Developer: Added virtual File Management with a Google Drive-style manager, code and WYSIWYG editors, media viewer modal, bulk selection (move/copy/download/delete), and password-protected files with session unlock.",
      "Bunny Developer: Added JIRA-style Project Management with kanban boards, threaded task comments, board settings (sections and custom fields), and project-wide board settings.",
      "Bunny Developer: Added the Outline and Architecture builders with AI generation and Markdown/HTML export, plus the Agent Manager for handing work off to agents.",
      "Bunny Developer: Added the Bunny Developer agent (ai/agents) and a YAML task backlog (ai/tasks) for driving module work.",
      "Catalog: Added the Bunny Developer card to the application catalog.",
    ],
    apps: [
      CatalogApp.BunnyDeveloper,
      CatalogApp.Catalog
    ],
    dates: [
      "2026-09-28",
      "2026-09-29",
      "2026-10-01",
      "2026-10-02"
    ]
  },
  {
    version: "v4.6.3",
    title: "Version 4.6.3: BunnyCase Hot Seat & Refactor, LemonCoder Mermaid Editor, and BunnyBook Skills Patterns",
    content: [
      "BunnyCase: Added the Hot Seat training mode that reverses the Conversation Trainer — the AI role-plays the persona while the trainee challenges it, with Issue Handling, Job Interview, Discussion, and Mental Health prompt sets.",
      "BunnyCase: Refactored the persona, simulator, trainer, and gauntlet prompts into dedicated per-mode prompt sets and added a 30-trait persona multi-select.",
      "BunnyCase: Removed the legacy Agent Persona and Sentiment Analytics modules and renamed the shelf navigation to Personas and Cases.",
      "LemonCoder: Added a Mermaid editor with a View/Edit toggle, diagram-type template picker, and Text, Split, Visual, and Layout modes, including WYSIWYG layout persistence for flowcharts.",
      "LemonCoder: Added Mermaid renderers covering Flowchart, Sequence, Class, ER, Gantt, Journey, and other diagram types.",
      "BunnyBook: Added new skills-market patterns including Guide & Tip Focus, Four-Phase Structure, Methodological Analysis, Decision-Maker Overview, Expert Perspective, Implementation-First, and STAR Method.",
    ],
    apps: [
      CatalogApp.BunnyCase,
      CatalogApp.LemonCoder,
      CatalogApp.BunnyBook
    ],
    dates: [
      "2026-09-19",
      "2026-09-21",
      "2026-09-22",
      "2026-09-24",
      "2026-09-27"
    ]
  },
  {
    version: "v4.6.2",
    title: "Version 4.6.2: BunnyStudio Transformer Embeddings & Knowledge Base Improvements, Prompt Input Hashing, and System Enhancements",
    content: [
      "BunnyStudio: Added a local Transformers.js embedding engine with an embedding model picker, set as the default for new knowledge groups.",
      "BunnyStudio: Improved the knowledge base Resources tab with text and source code file support, language detection, and code-aware chunking.",
      "BunnyStudio: Encrypt Feature",
      "System: Added a SAME_ORIGIN env toggle to bypass the Bunny Studio same-origin API guard when calling from another origin.",
      "System: Improved the PM2 workflow with a start:pm2 script, updated port, and boot service setup documentation.",
      "Catalog: Streamlined the header navigation by removing the OpenCode Go link and hiding the Documentation and Support links.",
    ],
    apps: [
      CatalogApp.BunnyStudio,
      CatalogApp.Catalog
    ],
    dates: [
      "2026-09-15",
      "2026-09-16",
      "2026-09-17",
      "2026-09-18"
    ]
  },
  {
    version: "v4.6.1",
    title: "Version 4.6.1 Release: Flow: Improved AI Steps, Studio: Better Instruction Response Rendering & Agent Pool Filter",
    content: [
      "BunnyFlow: Improve AI Assistent Steps Generation",
      "BunnyStudio: Improve Instruction Response Rendering",
      "BunnyStudio: Agent Filter By Agent Pool"
    ],
    apps: [
      CatalogApp.BunnyFlow,
      CatalogApp.BunnyStudio
    ],
    dates: [
      "2026-09-15"
    ]
  },
  {
    version: "v4.6.0",
    title: "Version 4.6.0: OpenCode Go Calculator, Helix Model Organization, Bunny Thinker AI Studio Steps and Bunny Book Reading",
    content: [
      "Helix: Reorganized the model layer into dedicated provider modules and refreshed the Open Router model list.",
      "BunnyThinker: Added anonymous Studio mode with an ideas picker, render crafting, and HeroUI compatibility fixes.",
      "BunnyThinker: Improved AI assisted steps generation with configurable AI Generate and AI Refine steps.",
      "BunnyBook: Improved the skills picker, book chapter reading content, and Facebook HTML export template.",
      "Catalog: Add OpenCode Go Calculator for pricing OpenCode Go model credits and regenerating its pricing dictionary.",
    ],
    apps: [
      CatalogApp.BunnyThinker,
      CatalogApp.BunnyBook,
      CatalogApp.Catalog
    ],
    dates: [
      "2026-09-08",
      "2026-09-09",
      "2026-09-10",
      "2026-09-11"
    ]
  },
  {
    version: "v4.5.0",
    title: "Version 4.5.0: Improve AI Assisted on Studio and Book, Lemon Coder CSV Editor, Improve Studio Knowledge Base and Added Bunny Helix",
    content: [
      "LemonCoder: Improve CSV Rendering and Added CSV Editor",
      "BunnyStudio: Improve knowledge base referencing(Reference, General, Mixed)",
      "BunnyStudio: Added AI Assisted Instruction Generation",
      "Helix: Improve OpenAI temperature support compatibility",
      "BunnyHelix: Added Bunny and Helix AI Assisted Generator adapter",
      "BunnyBook: Added Skill Market and Improve Book and Author Generator",
    ],
    apps: [
      CatalogApp.LemonCoder,
      CatalogApp.BunnyStudio,
      CatalogApp.BunnyBook
    ],
    dates: [
      "2026-09-03",
      "2026-09-07"
    ]
  },
  {
    version: "v4.4.2",
    title: "Version 4.4.2: Bunny Flow, Case, Book and Lemon Coder Update",
    content: [
      "Bunny Case: Added Discussion and Mental Health Mode",
      "Bunny Flow: Can adjsut steps and improve export to html",
      "Lemon Coder: Improve Bugs on header and fix logout button",
      "Bunny Book: Add Text To Speech and Add HTML Export"
    ],
    apps: [
      CatalogApp.BunnyCase,
      CatalogApp.BunnyFlow,
      CatalogApp.LemonCoder,
      CatalogApp.BunnyBook
    ],
    dates: [
      "2026-08-28",
      "2026-09-01",
      "2026-09-02"
    ]
  },
  {
    version: "v4.4.1",
    title: "Bunny Flow: Enhanced Rendering & HTML Export",
    content: [
      "Refined the render view for YAML and JSON documents, producing clearer and more readable output.",
      "Redesigned the export flow and polished the visual design when exporting workflows to HTML.",
      "Added new export options, giving more control over how workflows are exported."
    ],
    apps: [
      CatalogApp.BunnyFlow
    ],
    dates: ["2026-08-28"]
  },
  {
    version: "v4.4.0",
    title: "Bunny Studio: Improve Mobile Interface On Chat",
    content: [
      "Improve mobile friendly on chat and conversation of Bunny Studio"
    ],
    apps: [
      CatalogApp.BunnyStudio
    ],
    dates: [
      "2026-08-25"
    ]
  },
  {
    version: "v4.3.0",
    title: "Application Suite Launch",
    content: [
      "Introduced the Korevel Xenon application catalog.",
      "Added the Releases page to document every change shipped to the suite.",
      "Wired the catalog cards to launch their respective modules.",
    ],
    apps: [
      CatalogApp.BunnyStudio,
      CatalogApp.BunnyCase,
      CatalogApp.BunnyBook,
      CatalogApp.BunnyFlow,
      CatalogApp.BunnyThinker,
      CatalogApp.LemonCoder,
    ],
    dates: ["2026-08-25"],
  },
  {
    version: "v4.2.0",
    title: "Bunny Flow Workflow Refinements",
    content: [
      "Polished the YAML workflow builder and run variables modal.",
      "Improved variable group handling across pipeline stages.",
    ],
    apps: [CatalogApp.BunnyFlow],
    dates: ["2026-08-18"],
  },
  {
    version: "v4.1.0",
    title: "Bunny Thinker Memory & Thought Patterns",
    content: [
      "Added memory export templates and thought pattern validation.",
      "Enhanced the chain-of-thought stepper for structured reasoning.",
    ],
    apps: [CatalogApp.BunnyThinker],
    dates: ["2026-08-10"],
  },
];
