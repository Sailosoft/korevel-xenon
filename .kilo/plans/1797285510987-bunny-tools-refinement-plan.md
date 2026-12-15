# Plan — Job Posting interview questions

## Goal

In the Job Posting tool, once a posting review output exists, let the user generate interview questions for the candidate. Generation considers the posting input (including background) and the current review output, takes a difficulty parameter (`easy`, `intermediate`, `hard`) from a modal, gives each question a toggleable tip with advice on how to answer, and persists the questions with saved job-posting output.

## Decisions and assumptions

- "Interviewee questions" means questions the candidate may be asked in the interview, with advice/tips on how to answer them.
- Difficulty is chosen in a modal before generation; one current question set is stored per review output (regenerating replaces the previous set).
- Existing saved job-posting runs without questions remain valid and render unchanged (`interviewQuestions` is optional and non-indexed, so no Dexie migration).
- Use the shared `BTModal` and existing `BTJobPostingOutputView`; no new dependencies.
- Questions are saved inside the existing job-posting `output` object so the current save flow, library, and custom saved-output renderer all pick them up automatically.

## Data model and prompts

1. In `src/modules/bunny-tools/src/modules/tools/job-posting/BTJobPosting.Prompt.ts`:
   - Add `BTJobPostingDifficulty = "easy" | "intermediate" | "hard"`.
   - Add `BTJobPostingInterviewQuestion { question: string; tip: string }`.
   - Add `BTJobPostingInterviewQuestionSet { difficulty: BTJobPostingDifficulty; questions: BTJobPostingInterviewQuestion[] }`.
   - Add optional `interviewQuestions?: BTJobPostingInterviewQuestionSet` to `BTJobPostingOutput` (not part of `BTJobPostingAnalysis`/`sections`).
   - Add prompt constants/system instructions for interview-question generation: use the job posting + candidate background + current analysis (requirements, must-haves, pain points, topics to review), produce ~8–10 concrete questions tailored to the role and candidate background, and include for each question a short practical answer tip (what to emphasize, structure, evidence to use, pitfalls to avoid). Keep difficulty behavior explicit: easy = core/fundamental screening, intermediate = applied/role-specific problem solving, hard = deep/systems/trade-off or edge-case questions. Avoid fabricating candidate experience; when background is thin, tips should help answer honestly.
   - Add a small difficulty option list/labels for UI reuse.

2. In `src/modules/bunny-tools/src/modules/tools/job-posting/BTJobPosting.Server.ts`:
   - Add structured schema and normalizer for interview questions (`difficulty`, `questions[]` with `question` and `tip`, trim/remove empty, cap to ~12).
   - Add server action `btGenerateInterviewQuestions(params: { input: BTJobPostingInput; analysis: BTJobPostingOutput; difficulty: BTJobPostingDifficulty; context?: BTRunContext }): Promise<BTJobPostingInterviewQuestionSet>`.
   - Validate non-empty posting/analysis and valid difficulty (fallback/default safely); build prompt via `btBuildPrompt` with the posting, background, difficulty, and analysis context; run through `btGenerateStructured`; normalize errors with `btNormalizeToolError("job-posting-interview", error)`.

## UI flow

3. Add `src/modules/bunny-tools/src/modules/tools/job-posting/BTJobPosting.InterviewQuestionsModal.tsx`:
   - Use `BTModal`.
   - Show a difficulty control (`Easy`, `Intermediate`, `Hard`; select or radio buttons, default `intermediate`), brief explanation of each level, Cancel and Generate buttons.
   - Support `open`, `running`, `error`, `onCancel`, and `onGenerate(difficulty)` props; disable actions while running and show inline error for retry.

4. Update `src/modules/bunny-tools/src/modules/tools/job-posting/BTJobPosting.Output.tsx`:
   - Keep rendering `output.sections`.
   - Render an "Interview questions" area when `output.interviewQuestions` exists:
     - Show the difficulty badge and numbered questions.
     - Add a per-question `Show tip` / `Hide tip` button that toggles an advice panel (`tip`) for that question.
   - Accept optional `onGenerateQuestions?: () => void` and `generating?: boolean` props to render a `Generate interview questions` button in the live output view (label can indicate regenerate when a set already exists). Saved output rendering from `BTSavedOutputView` passes no callback, so saved views display the saved questions/tips without a generation button.

5. Update `src/modules/bunny-tools/src/modules/tools/job-posting/BTJobPosting.Component.tsx`:
   - Track modal state (`questionsModalOpen`), request state (`questionsRunning`), modal error, and `savedRunId`.
   - Add `openQuestionsModal()` and `generateQuestions(difficulty)` handlers: call `btGenerateInterviewQuestions` with current `input`, current `output`, `ctx.context`, and selected difficulty; on success update output immutably with `interviewQuestions` so the rendered output and save bar immediately include it; close modal on success and clear error. Keep modal open and show error on failure.
   - Render the generate button via the output view (live mode only) once output exists; reset `savedRunId` and modal state when a fresh posting review is generated.
   - Pass `savedRunId`, `onSaved={(run) => setSavedRunId(run.id)}`, and the updated output to `BTSaveBar` so:
     - Saving after generating questions stores the questions in the saved output.
     - Generating questions after an earlier save and pressing Update Library updates that same saved run with the new `interviewQuestions`.
   - Existing saved outputs without `interviewQuestions` continue to render normally; `BTSavedOutputView`'s existing job-posting branch needs no shape change because it renders `BTJobPostingOutputView` with the stored output.

## Validation

6. Run `node node_modules/typescript/bin/tsc --noEmit`, scoped ESLint for `src/modules/bunny-tools`, and `node node_modules/next/dist/bin/next build`.
7. Manual checks:
   - Generate review output, click `Generate interview questions`, confirm modal opens with Easy/Intermediate/Hard and generation uses the selected difficulty.
   - Confirm each question displays a working Show/Hide tip toggle and loading/error states behave correctly.
   - Save review output with questions, reopen from Saved Outputs/library/dropdown, and confirm questions + tips are present and render read-only (no generate button).
   - Save a review first, generate questions afterward, press Update Library, and confirm the saved run is updated with questions.
   - Open a legacy saved job-posting output without questions and confirm it renders unchanged.
