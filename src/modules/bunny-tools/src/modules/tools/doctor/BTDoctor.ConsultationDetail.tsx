"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  Trash2,
} from "lucide-react";
import {
  btCopyText,
  btDownloadText,
  btExportFilename,
  btOutputToText,
} from "../../../btFunctions.export";
import { btErrorMessage } from "../../../btFunctions";
import type {
  BTDoctorOutput,
  BTDoctorQuestionAnswer,
} from "./BTDoctor.Prompt";
import { btAnswerDoctorQuestion } from "./BTDoctor.Server";
import { BT_HEALTH_AI_CONSENT_KEY } from "./BTDoctor.Functions";
import { BTDoctorConsentModal } from "./BTDoctor.ConsentModal";
import type { HelixAIProvider } from "@/src/modules/helix";
import {
  btDeleteConsultation,
  btGetConsultation,
  btGetPatient,
  btListHealthRecords,
} from "./BTDoctor.Repository";
import { BTDoctorOutputView } from "./BTDoctor.Output";
import { BTDoctorSearchModal } from "./BTDoctor.SearchModal";

export interface BTDoctorConsultationDetailPageProps {
  consultationId: string;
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

export function BTDoctorConsultationDetailPage({
  consultationId,
}: BTDoctorConsultationDetailPageProps) {
  const router = useRouter();
  const data = useLiveQuery(async () => {
    const consultation = await btGetConsultation(consultationId);
    if (!consultation) {
      return { consultation: null, patient: null, records: [] };
    }
    const patient = await btGetPatient(consultation.patientId);
    const records = await btListHealthRecords(consultation.patientId);
    return { consultation, patient: patient ?? null, records };
  }, [consultationId]);

  const [searchQuery, setSearchQuery] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
    action?.();
  };

  const includedRecords = useMemo(() => {
    if (!data?.consultation) return [];
    const ids = new Set(data.consultation.includedRecordIds);
    return data.records.filter((record) => ids.has(record.id));
  }, [data]);

  if (data === undefined) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
      </div>
    );
  }

  if (!data.consultation) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-2xl border border-dashed border-[#ece2d0] bg-white p-10 text-center">
        <FileText className="h-8 w-8 text-amber-500" />
        <p className="text-sm font-semibold text-[#2a2118]">
          Consultation not found
        </p>
        <Link
          href="/modules/bunny-tools/doctor/consultations"
          className="text-xs font-medium text-amber-700 hover:underline"
        >
          Back to consultations
        </Link>
      </div>
    );
  }

  const consultation = data.consultation;
  const patient = data.patient;
  const output = consultation.output as unknown as BTDoctorOutput;
  const text = btOutputToText(consultation.output, "markdown");
  const savedInput = consultation.input as {
    concerns?: string;
    symptoms?: string;
    history?: string;
  };
  const inputBlocks = [
    { label: "Chief concern", value: savedInput.concerns },
    { label: "Symptoms", value: savedInput.symptoms },
    { label: "History and notes", value: savedInput.history },
  ].filter((block) => typeof block.value === "string" && block.value.trim());

  const askQuestion = (question: string): Promise<BTDoctorQuestionAnswer> =>
    new Promise((resolve, reject) => {
      const action = () => {
        const runContext = consultation.provider
          ? {
              aiConfig: {
                provider: consultation.provider as HelixAIProvider,
                model: consultation.model,
              },
            }
          : undefined;
        void btAnswerDoctorQuestion({
          question,
          consultationContext: JSON.stringify(consultation.output).slice(0, 12_000),
          context: runContext,
        })
          .then(resolve)
          .catch(reject);
      };
      if (consentReady) {
        action();
        return;
      }
      pendingConsentAction.current = action;
      setConsentOpen(true);
    });

  const copy = async () => {
    if (await btCopyText(text)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const download = () => {
    btDownloadText(
      btExportFilename(consultation.title, "markdown"),
      text,
      "text/markdown;charset=utf-8",
    );
  };

  const remove = async () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete consultation "${consultation.title}"?`)
    ) {
      return;
    }
    try {
      await btDeleteConsultation(consultation.id);
      router.push(
        patient
          ? `/modules/bunny-tools/doctor/patients/${patient.id}`
          : "/modules/bunny-tools/doctor/consultations",
      );
    } catch (deleteError) {
      setError(btErrorMessage(deleteError));
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={
            patient
              ? `/modules/bunny-tools/doctor/patients/${patient.id}`
              : "/modules/bunny-tools/doctor/consultations"
          }
          className="flex items-center gap-1 text-xs font-medium text-[#7a6547] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {patient ? patient.displayName : "Consultations"}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={copy}
            className="flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-3 py-2 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={download}
            className="flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-3 py-2 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download
          </button>
          <button
            type="button"
            onClick={remove}
            className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
            aria-label="Delete consultation"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      <header className="bt-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <CalendarClock className="h-5 w-5 text-amber-600" />
          <h1 className="text-xl font-bold text-[#2a2118]">
            {consultation.title}
          </h1>
          <span className="rounded-full bg-[#f1e8d8] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#7a6547]">
            {consultation.status}
          </span>
          {consultation.deidentified && (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
              de-identified
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-[#8a7960]">
          {patient ? (
            <Link
              href={`/modules/bunny-tools/doctor/patients/${patient.id}`}
              className="font-medium text-amber-700 hover:underline"
            >
              {patient.displayName}
            </Link>
          ) : (
            "Unknown patient"
          )}{" "}
          · {formatDate(consultation.encounterDate)}
          {consultation.provider
            ? ` · ${consultation.provider}/${consultation.model ?? ""}`
            : ""}
        </p>
      </header>

      {inputBlocks.length > 0 && (
        <section className="bt-card">
          <div className="bt-card-header text-sm">Consultation input</div>
          <div className="flex flex-col gap-3 p-4">
            {inputBlocks.map((block) => (
              <div key={block.label}>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8a7960]">
                  {block.label}
                </p>
                <p className="mt-0.5 whitespace-pre-wrap text-sm text-[#5a4630]">
                  {block.value}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bt-card">
        <div className="bt-card-header text-sm">Consultation note</div>
        <div className="bt-card-body">
          <BTDoctorOutputView
            output={output}
            onSearch={(query) => setSearchQuery(query)}
            onAskQuestion={askQuestion}
          />
        </div>
      </section>

      {includedRecords.length > 0 && (
        <section className="bt-card">
          <div className="bt-card-header text-sm">
            Source records ({includedRecords.length})
          </div>
          <div className="flex flex-col divide-y divide-[#f1e8d8]">
            {includedRecords.map((record) => (
              <div key={record.id} className="px-4 py-2">
                <p className="text-xs font-semibold text-[#2a2118]">
                  {record.title}
                </p>
                <p className="text-[11px] text-[#8a7960]">
                  {record.kind} · {formatDate(record.recordedAt)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {consultation.chartSnapshot && (
        <details className="bt-card overflow-hidden">
          <summary className="bt-card-header cursor-pointer text-sm">
            Chart context used for this consultation
          </summary>
          <pre className="bt-scroll max-h-72 overflow-auto whitespace-pre-wrap px-4 py-3 text-[11px] text-[#5a4630]">
            {consultation.chartSnapshot}
          </pre>
        </details>
      )}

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

export default BTDoctorConsultationDetailPage;
