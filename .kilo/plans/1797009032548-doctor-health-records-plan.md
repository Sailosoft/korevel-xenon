# Doctor → Health Records workspace

## Goal

Turn the single-form Doctor tool into a local-first, hospital-style health
workspace: patients with separated charts, an EMR-style record timeline, saved
consultations, and keyword-driven search modals backed by a Google iframe.

## Decisions (confirmed)

- **Patients:** local profiles for the user + family, no auth, IndexedDB only.
- **Chart depth:** practical personal chart — demographics plus structured
  allergies, conditions, medications, immunizations, vitals, labs, procedures,
  family history, notes, and documents (text entries, no file blobs).
- **Consultations:** one structured note per run, saved to the patient chart;
  no follow-up chat in v1.
- **AI privacy:** consent gate, de-identified prompt by default (age/sex and
  selected chart data only, no name or exact DOB), records sent only when the
  user selects them.
- **Search modal:** embed
  `https://www.google.com/search?igu=1&q=<query>` best-effort, with a visible
  warning, always-available “Open in new tab”, and trusted-source fallback links.
- **Route:** keep `/modules/bunny-tools/doctor` (nav id/tool id stay `doctor`)
  so existing links and saved runs keep working.

## Current state / boundaries

- `BTDoctor.Component.tsx` is a single concern form using `BTToolLayout`.
- `BTDoctor.Server.ts` returns `summary`, `considerations`, `questionsToAsk`,
  `specialistType`, `urgency`, `redFlags`, `disclaimer`.
- Saved outputs live in `BunnyToolsDataDB.savedRuns` via
  `BTLibrary.Repository.ts`; configuration lives in `BunnyToolsDB`.
- `BTToolContextBar` + `useBTToolContext` already provide agent/skills/variables
  and produce `BTRunContext`.
- `BTSavedOutputsMenu` renders nothing outside a `BTSavedOutputProvider`, so new
  patient pages can reuse `BTToolContextBar` without the saved-run picker.
- Next.js 16: bunny-tools pages are client components; dynamic route pages
  should use `useParams()` rather than a Promise `params` prop.

## Data model

Add to `src/modules/bunny-tools/src/types/BTTypes.ts`:

```ts
export interface BTPatient extends BTEntity {
  displayName: string;
  dateOfBirth?: string;        // YYYY-MM-DD
  sexAtBirth?: "female" | "male" | "intersex" | "unknown";
  bloodType?: string;
  allergiesSummary?: string;   // quick banner; full entries live in records
  notes?: string;
  color?: string;              // accent key for avatar
  archived?: 0 | 1;            // numeric for IndexedDB indexing
}

export type BTHealthRecordKind =
  | "condition" | "medication" | "allergy" | "immunization"
  | "vital" | "lab" | "procedure" | "family-history"
  | "note" | "document";

export type BTHealthRecordStatus =
  | "active" | "resolved" | "historical" | "unknown";

export interface BTHealthRecord extends BTEntity {
  patientId: string;
  kind: BTHealthRecordKind;
  title: string;
  details?: string;            // free text/markdown; vitals/labs live here in v1
  status?: BTHealthRecordStatus;
  recordedAt: string;          // YYYY-MM-DD
  source?: string;
  tags?: string[];             // unindexed
}

export type BTConsultationStatus = "draft" | "completed";

export interface BTConsultation extends BTEntity {
  patientId: string;
  encounterDate: string;       // YYYY-MM-DD
  title: string;
  input: Record<string, unknown>;   // BTDoctorInput snapshot
  output: Record<string, unknown>;  // BTDoctorOutput snapshot
  includedRecordIds: string[];
  includedChartSummary: boolean;
  deidentified: boolean;
  chartSnapshot?: string;      // exactly what was sent as chart context
  status: BTConsultationStatus;
  provider?: string;
  model?: string;
  agentId?: string;
  skillIds: string[];
  searchTerms: string[];       // denormalized for list/search
}
```

### Dexie migration (additive v3)

- `BTDataMigration.ts`: add
  `patients: "id, displayName, archived, createdAt, updatedAt"`,
  `healthRecords: "id, patientId, kind, recordedAt, createdAt, updatedAt"`,
  `consultations: "id, patientId, status, encounterDate, createdAt, updatedAt"`.
- `BTDataDatabase.ts`: declare the three tables plus `BTRepository` instances.
- Do not change v1/v2 stores; existing `savedRuns` and `decisions` stay intact.

### Repository

New `src/modules/bunny-tools/src/modules/tools/doctor/BTDoctor.Repository.ts`:

- Patients: `btListPatients`, `btGetPatient`, `btCreatePatient`,
  `btUpdatePatient`, `btArchivePatient`, `btDeletePatientCascade`.
- Records: `btListHealthRecords(patientId)`, `btCreateHealthRecord`,
  `btUpdateHealthRecord`, `btDeleteHealthRecord`.
- Consultations: `btListConsultations(patientId?)`, `btGetConsultation`,
  `btCreateConsultation`, `btUpdateConsultation`, `btDeleteConsultation`.
- `btDeletePatientCascade` wraps a Dexie transaction over all three tables.
- Every record/consultation helper requires `patientId`; no cross-patient query
  helpers.

## Routes and navigation

```
/modules/bunny-tools/doctor                              Patients dashboard
/modules/bunny-tools/doctor/patients/[patientId]         Patient chart
/modules/bunny-tools/doctor/patients/[patientId]/consult New consultation
/modules/bunny-tools/doctor/consultations                All consultations
/modules/bunny-tools/doctor/consultations/[id]           Consultation detail
```

- New dynamic route files are client components using `useParams()`.
- `BTShell.config.ts`: rename the Personal section to **Health**, keep the
  Doctor/Stethoscope icon, and add `Patients` (`/doctor`) and `Consultations`
  (`/doctor/consultations`).
- `BTCatalog.tools.ts`: update the Doctor description to “Patient charts,
  records, and AI-assisted consultations”; keep id/shortName/route.

## Components (doctor folder)

Follow existing `BTDoctor.*.tsx` naming and `bt-card` / amber-charcoal styling.

- `BTDoctor.Workspace.tsx` — dashboard: patient search, patient cards (initials,
  age/sex, allergy badge, active conditions, last consultation), create-patient
  action, recent consultations.
- `BTDoctor.Patient.tsx` — patient chart: sticky patient banner, tabs
  Overview / Records / Consultations; quick add record; edit/archive patient.
- `BTDoctor.PatientForm.tsx` — create/edit patient modal.
- `BTDoctor.RecordForm.tsx` — add/edit record modal; kind select, title, details,
  status, event date, source.
- `BTDoctor.Consultation.tsx` — consultation form + live output. Left: encounter
  date, chief complaint (required), symptoms, history, additional notes, include
  chart summary toggle, de-identify toggle, record picker, consent notice.
  Right: `BTDoctor.Output` plus “Save to chart”. Use `useBTToolContext` and
  `BTToolContextBar`; do not use `BTToolLayout`.
- `BTDoctor.Consultations.tsx` — cross-patient consultation list with patient
  filter, date, urgency, status.
- `BTDoctor.ConsultationDetail.tsx` — read-only saved note, source records,
  export/copy, delete.
- `BTDoctor.Output.tsx` — findings, keyword chips, questions, specialist,
  urgency, red flags, disclaimer; legacy fallback to `considerations`.
- `BTDoctor.SearchModal.tsx` — Google iframe modal + fallback links.
- `BTDoctor.ConsentModal.tsx` — one-time AI disclosure.
- `BTDoctor.Functions.ts` — pure helpers: age from DOB, patient meta, record
  grouping, de-identified context builder, name redaction, search-term
  extraction, consultation title.
- Delete/replace `BTDoctor.Component.tsx` once the new routes are wired.

## AI prompt and server action

### Prompt (`BTDoctor.Prompt.ts`)

- Extend `BTDoctorInput` with optional `patientContext?: string`.
- Add:

```ts
export interface BTDoctorFinding {
  title: string;
  detail: string;
  category?: string;
  keywords: string[];
  significance?: string;
}
```

- Extend `BTDoctorOutput` with `findings: BTDoctorFinding[]` and
  `searchTerms: string[]`; keep `considerations?: string[]` optional for legacy.
- System prompt: medical-information organizer, never diagnose/prescribe;
  “findings to discuss”; flag red flags and urgent evaluation; produce 1–4
  neutral Google search keywords per finding; never include patient names.
- Template: concerns, symptoms, history, and patient context.

### Server (`BTDoctor.Server.ts`)

- Add `findings` (array of object: title/detail/category/significance + array
  keywords) and `searchTerms` (array of strings) to `DOCTOR_SCHEMA`.
- Normalize nested findings defensively; derive `searchTerms` from findings when
  the model omits them; cap/dedupe keywords.
- Keep `maxToken` around 4500.
- Keep `btRunDoctor(input, context)` signature; chart context arrives in
  `input.patientContext` and selected records in the existing `input.records`.

### De-identified context

`BTDoctor.Functions.ts` builds the context:

- Omit display name and exact DOB when `deidentified` (age only).
- Replace case-insensitive occurrences of the patient name with `[patient]` in
  all text sent.
- Include only active conditions/allergies/medications plus explicitly selected
  records.
- Store the exact built context in `BTConsultation.chartSnapshot`.

## Search modal behavior

- New helper in `btFunctions.ts`: `btGoogleEmbedSearchUrl(query)` returning
  `https://www.google.com/search?igu=1&q=<encoded>`.
- Modal opens from keyword chips and “Search all”.
- Header: editable query input + Go; warning:
  “Search terms are sent to Google. If the frame is blank, Google blocked
  embedding — open in a new tab.”
- Body: responsive iframe (`title`, `loading="lazy"`,
  `referrerPolicy="no-referrer"`, full height). Do not sandbox it; sandboxing
  breaks Google scripts.
- Footer links always visible: Google (new tab), MedlinePlus, Mayo Clinic, NHS,
  PubMed. Close on Escape/backdrop.
- Do not attempt to detect X-Frame-Options failure; cross-origin frames hide it.
  The warning + external links are the fallback.

## Privacy and safety

- One-time consent stored in `localStorage` (`bt-health-ai-consent-v1`) before
  the first AI consultation: records stay in this browser, selected text is sent
  to the configured AI provider.
- Persistent compact notice on the consultation form; stronger warning when
  de-identify is off.
- Always show the medical disclaimer on consultation input/output and chart
  pages.
- Search terms are not stored as patient records; only the consultation output
  keeps keywords for later display.

## Implementation order

1. Add types, Dexie v3 stores, repositories, and barrel exports.
2. Update prompt types/system/template and server schema/normalization.
3. Add pure helpers (`BTDoctor.Functions.ts`) and Google embed helper.
4. Build `BTDoctor.SearchModal`, `BTDoctor.Output`, and `BTDoctor.ConsentModal`.
5. Build dashboard, patient chart, record form, and patient form.
6. Build consultation form, global consultations list, and detail page.
7. Add the five routes; update shell nav and catalog description.
8. Remove the old single-form component and update the doctor page.
9. Update `README.md` (routes, databases, privacy note).

## Validation

- `npm run lint`
- `npx tsc --noEmit`
- `npm run build`
- Manual:
  - Create two patients and verify records/consultations never cross between
    them.
  - Add each record kind; edit and delete; reload and confirm persistence.
  - Run a consultation with consent, verify name/DOB are absent from the
    de-identified prompt path, and save it to the chart.
  - Open a keyword chip; confirm the Google iframe attempt, warning, and external
    fallback links.
  - Open an existing DB with saved runs; confirm migration preserves them and
    Library still works.
  - Archive/delete a patient; confirm cascade delete and no orphan records.

## Risks / edge cases

- Google’s `igu=1` is unofficial and may stop working; the external fallback is
  mandatory.
- Health data is real family data: keep records local, gate AI calls, and default
  to de-identification. Free-text name redaction is best-effort, not guaranteed.
- Consultation storage is separate from `savedRuns`; avoid double-saving the same
  note to Library in v1.
- Dexie v3 must stay additive; do not edit v1/v2 store definitions.
- Large charts should not be sent wholesale; require explicit record selection.

## Out of scope (v1)

File/PDF attachments, OCR import into the chart, cloud sync, multi-user auth,
encryption at rest, FHIR/HL7, scheduling, prescriptions, clinical chat,
printable chart summaries, and automated tests (no test runner is configured).
