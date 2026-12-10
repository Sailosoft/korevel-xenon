# Intent

I want to create new modules that it has own app shell, new routing and catalogs. Bunny Tools

The purpose of this bunny tools is to put all my ideas that was an ai-assisted tools. a catalog of collection of tools.

These bunny tools are all ai generation tools that generate output via ai.

# Plan

- Build its own app shell

- Create a catalog for it

- new routing

- in its app shell there would be ai settings to choose universally by the ai tools

- create its own dexie db. but seperate dexie db for its internal tool collection

- The tools would be 1-20 more tools.

- its has it own.

    -    Agents - (support AI Created Agent)

    -    AI Settings - Model Provider Selector

    -    Skills - (Support AI Assist Skill)

    -  Variables - (Support AI Assist Skill) that these variable can be universally used by tools.

- For the first few tools are:

    1. BunnyToolEmail - Revwrite email drafs into improve grammar and ready emails

    2. BunnyToolDiagramBuilder - Accepts input then generated controlled structure diagram config not direct mermaid diagram the translate the structured diagram into mermaid support lanauged rendering.

    3. BunnToolJobPostingReview - Review job posting. then generate key structure(Structured Extraction) to consider:  "Frequency & Weighting Analysis", ""Pain Point" Extraction", "Transferable Skill Translator", "Ghost Job & Red Flag Detector", "Keyword Coverage Check", "Counter Resume Description For That Job Posisition" and "Topics to Review Reference on Job Posting", "True Core Mission", "Non-Negotiable Must-Haves", "Wish-List / Nice-to-Haves", ""

    4. BunnyToolArchitectureBuilder - it has accept input (business idea or concept), templates field(there is predefined fields to be there) the template fields has capable to arrange template fields add or remove on the ply, alternatives save the template field arrangement then generate the architecture. also had built in chat to talk through or recommend architecture trade off and improvement

5. BunnyToolMockData - it capable or ai assisted to construct fields. then ai generate csv record or request a pg sql seeding.

6. BunnyToolOCR - Extract records or extract on defined structure.

7. BunnyToolBrainStorm - just give it an idea and it brainstorm.

8. BunnyToolRoadMap - it breaks an idea into a skills goal to achive, milestone, action iteams and projects to practice to do or build

9. BunnyToolMusicAndPoem - It helps generate a music or poem, refine existing your own music lyrics.

10. BunnyToolMentalModel - a tool that helps first principle, secord order thinking and perconal decisions.

11. BunnyToolDoctor - a synergy ai-assisted like doctor by inputs gathering your concerns, history and records and make a advices and which doctor facility to consider.

12. BunnyToolGamer - a synergy ai-assited to build game ideas with structured output and propose stages.

# Specs

Prepend: BT{Class}.ts, btFunctions.

Directories

Modules - \src\modules

folder directory - src\modules\bunny-tools