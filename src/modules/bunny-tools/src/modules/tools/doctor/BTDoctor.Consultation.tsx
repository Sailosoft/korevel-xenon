"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  FileText,
  Loader2,
  Save,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import {
  BTButton,
  BTField,
  BTRunButton,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_DOCTOR_DISCLAIMER,
  BT_DOCTOR_TEMPLATE,
  type BTDoctorInput,
  type BTDoctorOutput,
  type BTDoctorQuestionAnswer,
} from "./BTDoctor.Prompt";
import { btAnswerDoctorQuestion, btRunDoctor } from "./BTDoctor.Server";
import {
  BT_HEALTH_AI_CONSENT_KEY,
  btBuildChartSummary,
  btBuildConsultationChartSnapshot,
  btBuildSelectedRecordsBlock,
  btConsultationTitle,
  btDoctorSearchTerms,
  btHealthRecordKindLabel,
  btIsActiveRecord,
  btPatientAvatarClass,
  btPatientInitials,
  btPatientMeta,
  btRedactText,
  btTodayIso,
} from "./BTDoctor.Functions";
import {
  btCreateConsultation,
  btGetPatient,
  btListHealthRecords,
} from "./BTDoctor.Repository";
import { BTDoctorOutputView } from "./BTDoctor.Output";
import { BTDoctorSearchModal } from "./BTDoctor.SearchModal";
import { BTDoctorConsentModal } from "./BTDoctor.ConsentModal";

const TOOL = btGetTool("doctor")!;
const KNOWN_VALUES = ["concerns", "symptoms", "history"];

const EMPTY: BTDoctorInput = {
  concerns: "",
  symptoms: "",
  history: "",
  records: "",
  patientContext: "",
};

export interface BTDoctorConsultationPageProps {
  patientId: string;
}

function formatDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

export function BTDoctorConsultationPage({
  patientId,
}: BTDoctorConsultationPageProps) {
  const router = useRouter();
  const data = useLiveQuery(async () => {
    const patient = await btGetPatient(patientId);
    if (!patient) return { patient: null, records: [] };
    return { patient, records: await btListHealthRecords(patientId) };
  }, [patientId]);

  const [input, setInput] = useState<BTDoctorInput>(EMPTY);
  const [encounterDate, setEncounterDate] = useState(btTodayIso());
  const [includeSummary, setIncludeSummary] = useState(true);
  const [deidentified, setDeidentified] = useState(true);
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([]);
  const [output, setOutput] = useState<BTDoctorOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string | null>(null);
  const [consentOpen, setConsentOpen] = useState(false);
  const [consentReady, setConsentReady] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(BT_HEALTH_AI_CONSENT_KEY) === "1";
    } catch {
      return false;
    }
  });
  const pendingConsentAction = useRef<(() => void) | null>(null);
  const ctx = useBTToolContext(TOOL, BT_DOCTOR_TEMPLATE, KNOWN_VALUES);

  const selectedRecords = useMemo(() => {
    const ids = new Set(selectedRecordIds);
    return (data?.records ?? []).filter((record) => ids.has(record.id));
  }, [data?.records, selectedRecordIds]);

  const patient = data?.patient ?? null;

  const buildRunInput = (): BTDoctorInput => {
    if (!patient) return input;
    const options = { deidentified, includeSummary };
    const redact = (text: string) =>
      deidentified ? btRedactText(text, patient) : text;
    return {
      concerns: redact(input.concerns),
      symptoms: redact(input.symptoms),
      history: redact(input.history),
      patientContext: btBuildChartSummary(
        patient,
        data?.records ?? [],
        options,
      ),
      records: redact(
        btBuildSelectedRecordsBlock(patient, selectedRecords, deidentified),
      ),
    };
  };

  const executeRun = async () => {
    setRunning(true);
    setError(null);
    try {
      const result = await btRunDoctor(buildRunInput(), ctx.context);
      setOutput(result);
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const requireConsent = (action: () => void) => {
    if (consentReady) {
      action();
      return;
    }
    pendingConsentAction.current = action;
    setConsentOpen(true);
  };

  const run = () => {
    if (!input.concerns.trim() && !input.symptoms.trim()) {
      setError("Describe at least one concern or symptom.");
      return;
    }
    requireConsent(() => void executeRun());
  };

  const acceptConsent = () => {
    try {
      window.localStorage.setItem(BT_HEALTH_AI_CONSENT_KEY, "1");
    } catch {
      // Storage may be unavailable; consent still applies to this session.
    }
    setConsentReady(true);
    setConsentOpen(false);
    const action = pendingConsentAction.current;
    pendingConsentAction.current = null;
    if (action) {
      action();
    } else {
      void executeRun();
    }
  };

  const askQuestion = (question: string): Promise<BTDoctorQuestionAnswer> =>
    new Promise((resolve, reject) => {
      requireConsent(() => {
        const consultationContext = output
          ? JSON.stringify(output).slice(0, 12_000)
          : "";
        void btAnswerDoctorQuestion({
          question,
          consultationContext,
          context: ctx.context,
        })
          .then(resolve)
          .catch(reject);
      });
    });

  const save = async () => {
    if (!output || !patient) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await btCreateConsultation({
        patientId: patient.id,
        encounterDate,
        title: btConsultationTitle(patient, input.concerns, encounterDate),
        input: input as unknown as Record<string, unknown>,
        output: output as unknown as Record<string, unknown>,
        includedRecordIds: selectedRecordIds,
        includedChartSummary: includeSummary,
        deidentified,
        chartSnapshot: btBuildConsultationChartSnapshot(
          patient,
          selectedRecords,
          { deidentified, includeSummary },
        ),
        status: "completed",
        provider: ctx.context.aiConfig?.provider,
        model: ctx.context.aiConfig?.model,
        agentId: ctx.agentId ?? undefined,
        skillIds: ctx.skillIds,
        searchTerms: btDoctorSearchTerms(output),
      });
      router.push(`/modules/bunny-tools/doctor/consultations/${saved.id}`);
    } catch (saveError) {
      setError(btErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  if (data === undefined) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-2xl border border-dashed border-[#ece2d0] bg-white p-10 text-center">
        <Stethoscope className="h-8 w-8 text-amber-500" />
        <p className="text-sm font-semibold text-[#2a2118]">Patient not found</p>
        <Link
          href="/modules/bunny-tools/doctor"
          className="text-xs font-medium text-amber-700 hover:underline"
        >
          Back to patients
        </Link>
      </div>
    );
  }

  const allergyText =
    patient.allergiesSummary?.trim() ||
    data.records
      .filter((record) => record.kind === "allergy" && btIsActiveRecord(record))
      .map((record) => record.title)
      .join(", ");

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`/modules/bunny-tools/doctor/patients/${patient.id}`}
          className="flex items-center gap-1 text-xs font-medium text-[#7a6547] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to chart
        </Link>
        <span className="flex items-center gap-1.5 text-[11px] text-[#8a7960]">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          Records stay in this browser
        </span>
      </div>

      <header className="bt-card flex flex-wrap items-center gap-3 p-4">
        <div
          className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full text-base font-bold ${btPatientAvatarClass(patient.color)}`}
        >
          {btPatientInitials(patient.displayName)}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold text-[#2a2118]">
            New consultation · {patient.displayName}
          </h1>
          <p className="text-xs text-[#8a7960]">
            {btPatientMeta(patient) || "No demographics recorded"}
          </p>
        </div>
        {allergyText && (
          <span className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
            <AlertTriangle className="mt-0.5 h-3 w-3 flex-shrink-0" />
            Allergies: {allergyText}
          </span>
        )}
      </header>

      <BTToolContextBar
        state={ctx}
        supportsAgent={TOOL.supportsAgent}
        supportsSkills={TOOL.supportsSkills}
        supportsVariables={TOOL.supportsVariables}
      />

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section className="bt-card flex min-w-0 flex-col">
          <div className="bt-card-header text-sm">Consultation input</div>
          <div className="bt-card-body flex flex-1 flex-col gap-4">
            <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-[#7a6547]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-600" />
              <span>{BT_DOCTOR_DISCLAIMER}</span>
            </div>

            <BTField label="Encounter date">
              <BTTextInput
                type="date"
                value={encounterDate}
                onChange={(event) => setEncounterDate(event.target.value)}
              />
            </BTField>

            <BTField label="Chief concern" required>
              <BTTextArea
                value={input.concerns}
                onChange={(event) =>
                  setInput((previous) => ({
                    ...previous,
                    concerns: event.target.value,
                  }))
                }
                maxLength={BT_LIMITS.textField}
                className="min-h-20"
                placeholder="What prompted this consultation?"
              />
            </BTField>

            <BTField label="Symptoms">
              <BTTextArea
                value={input.symptoms}
                onChange={(event) =>
                  setInput((previous) => ({
                    ...previous,
                    symptoms: event.target.value,
                  }))
                }
                maxLength={BT_LIMITS.textField}
                className="min-h-20"
                placeholder="Onset, duration, severity, what makes it better or worse…"
              />
            </BTField>

            <BTField label="History and notes">
              <BTTextArea
                value={input.history}
                onChange={(event) =>
                  setInput((previous) => ({
                    ...previous,
                    history: event.target.value,
                  }))
                }
                maxLength={BT_LIMITS.textField}
                className="min-h-24"
                placeholder="Relevant history, medications, allergies, questions for the clinician…"
              />
            </BTField>

            <div className="flex flex-col gap-2 rounded-xl border border-[#ece2d0] bg-[#fbf7ef] p-3">
              <label className="flex items-center gap-2 text-xs font-medium text-[#5a4630]">
                <input
                  type="checkbox"
                  checked={includeSummary}
                  onChange={(event) => setIncludeSummary(event.target.checked)}
                  className="accent-amber-500"
                />
                Include chart summary in the AI prompt
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-[#5a4630]">
                <input
                  type="checkbox"
                  checked={deidentified}
                  onChange={(event) => setDeidentified(event.target.checked)}
                  className="accent-amber-500"
                />
                De-identify (remove name and exact date of birth)
              </label>
              {!deidentified && (
                <p className="flex items-start gap-1.5 text-[11px] text-rose-600">
                  <AlertTriangle className="mt-0.5 h-3 w-3 flex-shrink-0" />
                  The patient name and date of birth will be sent to your AI
                  provider.
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#ece2d0] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#5a4630]">
                  Attach chart records
                </p>
                <span className="text-[10px] text-[#8a7960]">
                  {selectedRecords.length} selected
                </span>
              </div>
              {data.records.length === 0 ? (
                <p className="mt-2 text-[11px] text-[#8a7960]">
                  No records in this chart yet. Add them from the patient page.
                </p>
              ) : (
                <div className="bt-scroll mt-2 flex max-h-56 flex-col gap-1 overflow-auto">
                  {data.records.map((record) => {
                    const checked = selectedRecordIds.includes(record.id);
                    return (
                      <label
                        key={record.id}
                        className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-xs text-[#5a4630] hover:bg-amber-50"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedRecordIds((previous) =>
                              checked
                                ? previous.filter((id) => id !== record.id)
                                : [...previous, record.id],
                            )
                          }
                          className="mt-0.5 accent-amber-500"
                        />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-[#2a2118]">
                            {record.title}
                          </span>
                          <span className="text-[10px] text-[#8a7960]">
                            {btHealthRecordKindLabel(record.kind)} ·{" "}
                            {formatDate(record.recordedAt)}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <BTRunButton
                running={running}
                onClick={run}
                label="Generate consultation"
                missingVariables={ctx.missingVariables}
              />
              <span className="max-w-[220px] text-[10px] leading-snug text-[#8a7960]">
                Selected text is sent to your configured AI provider for this
                run.
              </span>
            </div>
          </div>
        </section>

        <section className="bt-card flex min-w-0 flex-col">
          <div className="bt-card-header flex items-center justify-between text-sm">
            <span>Consultation draft</span>
            {output && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
                ready
              </span>
            )}
          </div>
          <div className="bt-card-body flex flex-1 flex-col gap-3">
            {running ? (
              <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-[#8a7960]">
                <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
                Organizing the consultation…
              </div>
            ) : output ? (
              <>
                <div className="bt-scroll min-h-48 flex-1 overflow-auto">
                  <BTDoctorOutputView
                    output={output}
                    onSearch={(query) => setSearchQuery(query)}
                    onAskQuestion={askQuestion}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ece2d0] pt-3">
                  <p className="text-[11px] text-[#8a7960]">
                    Saving adds this note to {patient.displayName}’s chart.
                  </p>
                  <BTButton onClick={save} disabled={saving}>
                    <Save className="h-3.5 w-3.5" />
                    {saving ? "Saving…" : "Save to chart"}
                  </BTButton>
                </div>
              </>
            ) : (
              <div className="flex min-h-48 flex-col items-center justify-center gap-2 p-6 text-center">
                <FileText className="h-7 w-7 text-amber-500" />
                <p className="text-sm font-medium text-[#5a4630]">
                  No consultation draft yet
                </p>
                <p className="max-w-xs text-xs text-[#8a7960]">
                  Generate a note to see findings, questions, urgency, and
                  searchable keywords.
                </p>
                <span className="mt-1 flex items-center gap-1 text-[10px] text-[#8a7960]">
                  <CalendarClock className="h-3 w-3" />
                  Encounter {formatDate(encounterDate)}
                </span>
              </div>
            )}
          </div>
        </section>
      </div>

      {searchQuery !== null && (
        <BTDoctorSearchModal
          key={searchQuery}
          query={searchQuery}
          onClose={() => setSearchQuery(null)}
        />
      )}
      {consentOpen && (
        <BTDoctorConsentModal
          open
          onAccept={acceptConsent}
          onCancel={() => {
            pendingConsentAction.current = null;
            setConsentOpen(false);
          }}
        />
      )}
    </div>
  );
}

export default BTDoctorConsultationPage;
