"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Activity,
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CalendarClock,
  ClipboardList,
  HeartPulse,
  Loader2,
  Pencil,
  Pill,
  Plus,
  Stethoscope,
  Syringe,
  Trash2,
} from "lucide-react";
import type { BTHealthRecord } from "../../../types/BTTypes";
import { btErrorMessage } from "../../../btFunctions";
import { BTButton } from "../../shared/BTForm";
import {
  btHealthRecordKindLabel,
  btHealthRecordStatusLabel,
  btIsActiveRecord,
  btPatientAge,
  btPatientAvatarClass,
  btPatientInitials,
  btPatientMeta,
} from "./BTDoctor.Functions";
import {
  btArchivePatient,
  btDeleteHealthRecord,
  btDeletePatientCascade,
  btGetPatient,
  btListConsultations,
  btListHealthRecords,
} from "./BTDoctor.Repository";
import { BTDoctorPatientForm } from "./BTDoctor.PatientForm";
import { BTDoctorRecordForm } from "./BTDoctor.RecordForm";

export interface BTDoctorPatientPageProps {
  patientId: string;
}

type Tab = "overview" | "records" | "consultations";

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

function RecordRow({
  record,
  onEdit,
  onDelete,
}: {
  record: BTHealthRecord;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-wrap items-start gap-3 border-b border-[#f1e8d8] px-4 py-3 last:border-b-0">
      <span className="rounded-full bg-[#f1e8d8] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#7a6547]">
        {btHealthRecordKindLabel(record.kind)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-[#2a2118]">{record.title}</p>
          {record.status && (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-800">
              {btHealthRecordStatusLabel(record.status)}
            </span>
          )}
        </div>
        <p className="text-[11px] text-[#8a7960]">
          {formatDate(record.recordedAt)}
          {record.source ? ` · ${record.source}` : ""}
        </p>
        {record.details && (
          <p className="mt-1 whitespace-pre-wrap text-xs text-[#5a4630]">
            {record.details}
          </p>
        )}
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onEdit}
          className="rounded-lg p-1.5 text-[#7a6547] hover:bg-amber-50"
          aria-label="Edit record"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
          aria-label="Delete record"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function BTDoctorPatientPage({ patientId }: BTDoctorPatientPageProps) {
  const router = useRouter();
  const data = useLiveQuery(async () => {
    const patient = await btGetPatient(patientId);
    if (!patient) return { patient: null, records: [], consultations: [] };
    return {
      patient,
      records: await btListHealthRecords(patientId),
      consultations: await btListConsultations(patientId),
    };
  }, [patientId]);

  const [tab, setTab] = useState<Tab>("overview");
  const [patientFormOpen, setPatientFormOpen] = useState(false);
  const [recordFormOpen, setRecordFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<BTHealthRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const records = data?.records ?? [];
    return {
      conditions: records.filter(
        (record) => record.kind === "condition" && btIsActiveRecord(record),
      ),
      allergies: records.filter(
        (record) => record.kind === "allergy" && btIsActiveRecord(record),
      ),
      medications: records.filter(
        (record) => record.kind === "medication" && btIsActiveRecord(record),
      ),
      immunizations: records.filter((record) => record.kind === "immunization"),
    };
  }, [data?.records]);

  if (data === undefined) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
      </div>
    );
  }

  if (!data.patient) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-2xl border border-dashed border-[#ece2d0] bg-white p-10 text-center">
        <Stethoscope className="h-8 w-8 text-amber-500" />
        <p className="text-sm font-semibold text-[#2a2118]">Patient not found</p>
        <p className="text-xs text-[#8a7960]">
          This chart may have been deleted.
        </p>
        <Link
          href="/modules/bunny-tools/doctor"
          className="text-xs font-medium text-amber-700 hover:underline"
        >
          Back to patients
        </Link>
      </div>
    );
  }

  const patient = data.patient;
  const allergyText =
    patient.allergiesSummary?.trim() ||
    grouped.allergies.map((record) => record.title).join(", ");

  const removeRecord = async (record: BTHealthRecord) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete "${record.title}" from this chart?`)
    ) {
      return;
    }
    try {
      await btDeleteHealthRecord(record.id);
    } catch (deleteError) {
      setError(btErrorMessage(deleteError));
    }
  };

  const toggleArchive = async () => {
    try {
      await btArchivePatient(patient.id, patient.archived !== 1);
    } catch (archiveError) {
      setError(btErrorMessage(archiveError));
    }
  };

  const removePatient = async () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `Delete ${patient.displayName} and all records and consultations? This cannot be undone.`,
      )
    ) {
      return;
    }
    try {
      await btDeletePatientCascade(patient.id);
      router.push("/modules/bunny-tools/doctor");
    } catch (deleteError) {
      setError(btErrorMessage(deleteError));
    }
  };

  const tabs: Array<{ id: Tab; label: string; count?: number }> = [
    { id: "overview", label: "Overview" },
    { id: "records", label: "Records", count: data.records.length },
    {
      id: "consultations",
      label: "Consultations",
      count: data.consultations.length,
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/modules/bunny-tools/doctor"
          className="flex items-center gap-1 text-xs font-medium text-[#7a6547] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All patients
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <BTButton variant="secondary" onClick={toggleArchive}>
            {patient.archived === 1 ? (
              <ArchiveRestore className="h-3.5 w-3.5" />
            ) : (
              <Archive className="h-3.5 w-3.5" />
            )}
            {patient.archived === 1 ? "Unarchive" : "Archive"}
          </BTButton>
          <BTButton variant="secondary" onClick={() => setPatientFormOpen(true)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </BTButton>
          <Link
            href={`/modules/bunny-tools/doctor/patients/${patient.id}/consult`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-[#2a2118] hover:bg-amber-400"
          >
            <Plus className="h-3.5 w-3.5" />
            New consultation
          </Link>
          <button
            type="button"
            onClick={removePatient}
            className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
            aria-label="Delete patient"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <header className="bt-card flex flex-wrap items-start gap-4 p-4">
        <div
          className={`flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full text-lg font-bold ${btPatientAvatarClass(patient.color)}`}
        >
          {btPatientInitials(patient.displayName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-[#2a2118]">
              {patient.displayName}
            </h1>
            {patient.archived === 1 && (
              <span className="rounded-full bg-[#f1e8d8] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#7a6547]">
                Archived
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#8a7960]">
            {btPatientMeta(patient) || "No demographics recorded"}
            {btPatientAge(patient.dateOfBirth) === null && patient.dateOfBirth
              ? " · check date of birth"
              : ""}
          </p>
          {allergyText && (
            <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
              <span>
                <span className="font-semibold">Allergies:</span> {allergyText}
              </span>
            </div>
          )}
          {patient.notes && (
            <p className="mt-2 whitespace-pre-wrap text-xs text-[#5a4630]">
              {patient.notes}
            </p>
          )}
        </div>
      </header>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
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

      <div className="flex flex-wrap items-center gap-1 border-b border-[#ece2d0]">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-t-lg border border-b-0 px-3 py-2 text-xs font-semibold transition-colors ${
              tab === item.id
                ? "border-[#ece2d0] bg-white text-[#2a2118]"
                : "border-transparent text-[#8a7960] hover:text-[#2a2118]"
            }`}
          >
            {item.label}
            {item.count !== undefined ? ` (${item.count})` : ""}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="bt-card">
            <div className="bt-card-header text-sm">Chart summary</div>
            <div className="grid grid-cols-2 gap-2 p-4">
              {[
                {
                  label: "Conditions",
                  items: grouped.conditions,
                  icon: Activity,
                },
                { label: "Allergies", items: grouped.allergies, icon: AlertTriangle },
                { label: "Medications", items: grouped.medications, icon: Pill },
                {
                  label: "Immunizations",
                  items: grouped.immunizations,
                  icon: Syringe,
                },
              ].map((group) => (
                <div
                  key={group.label}
                  className="rounded-xl border border-[#f1e8d8] bg-[#fbf7ef] p-3"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#7a6547]">
                    <group.icon className="h-3.5 w-3.5" />
                    {group.label}
                  </div>
                  <p className="mt-1 text-lg font-bold text-[#2a2118]">
                    {group.items.length}
                  </p>
                  <p className="truncate text-[11px] text-[#8a7960]">
                    {group.items.length > 0
                      ? group.items.map((record) => record.title).join(", ")
                      : "None recorded"}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="bt-card">
            <div className="bt-card-header flex items-center justify-between text-sm">
              Recent consultations
              <button
                type="button"
                onClick={() => setTab("consultations")}
                className="text-[11px] font-medium text-amber-700 hover:underline"
              >
                View all
              </button>
            </div>
            {data.consultations.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-8 text-center">
                <HeartPulse className="h-6 w-6 text-amber-500" />
                <p className="text-xs text-[#8a7960]">
                  No consultations yet. Start one to build the timeline.
                </p>
                <Link
                  href={`/modules/bunny-tools/doctor/patients/${patient.id}/consult`}
                  className="rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-semibold text-[#2a2118] hover:bg-amber-400"
                >
                  New consultation
                </Link>
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-[#f1e8d8]">
                {data.consultations.slice(0, 5).map((consultation) => (
                  <Link
                    key={consultation.id}
                    href={`/modules/bunny-tools/doctor/consultations/${consultation.id}`}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-amber-50"
                  >
                    <CalendarClock className="h-4 w-4 flex-shrink-0 text-amber-600" />
                    <span className="min-w-0 flex-1 truncate text-xs font-medium text-[#2a2118]">
                      {consultation.title}
                    </span>
                    <span className="text-[11px] text-[#8a7960]">
                      {formatDate(consultation.encounterDate)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="bt-card lg:col-span-2">
            <div className="bt-card-header flex items-center justify-between text-sm">
              Quick record
              <button
                type="button"
                onClick={() => setTab("records")}
                className="text-[11px] font-medium text-amber-700 hover:underline"
              >
                Open records
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 p-4">
              <BTButton
                onClick={() => {
                  setEditingRecord(null);
                  setRecordFormOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add record
              </BTButton>
              <span className="text-[11px] text-[#8a7960]">
                Conditions, medications, allergies, labs, vitals, notes, and more.
              </span>
            </div>
          </section>
        </div>
      )}

      {tab === "records" && (
        <section className="bt-card">
          <div className="bt-card-header flex items-center justify-between text-sm">
            Chart records
            <BTButton
              onClick={() => {
                setEditingRecord(null);
                setRecordFormOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add record
            </BTButton>
          </div>
          {data.records.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#8a7960]">
              No records yet. Add the patient’s conditions, medications, or a
              pasted lab result.
            </p>
          ) : (
            <div className="flex flex-col">
              {data.records.map((record) => (
                <RecordRow
                  key={record.id}
                  record={record}
                  onEdit={() => {
                    setEditingRecord(record);
                    setRecordFormOpen(true);
                  }}
                  onDelete={() => void removeRecord(record)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "consultations" && (
        <section className="bt-card">
          <div className="bt-card-header flex items-center justify-between text-sm">
            Consultations
            <Link
              href={`/modules/bunny-tools/doctor/patients/${patient.id}/consult`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-semibold text-[#2a2118] hover:bg-amber-400"
            >
              <Plus className="h-3 w-3" />
              New consultation
            </Link>
          </div>
          {data.consultations.length === 0 ? (
            <div className="flex flex-col items-center gap-2 p-8 text-center">
              <ClipboardList className="h-6 w-6 text-amber-500" />
              <p className="text-xs text-[#8a7960]">
                No consultations saved for this chart.
              </p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-[#f1e8d8]">
              {data.consultations.map((consultation) => (
                <Link
                  key={consultation.id}
                  href={`/modules/bunny-tools/doctor/consultations/${consultation.id}`}
                  className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-amber-50"
                >
                  <CalendarClock className="h-4 w-4 flex-shrink-0 text-amber-600" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-[#2a2118]">
                    {consultation.title}
                  </span>
                  <span className="rounded-full bg-[#f1e8d8] px-2 py-0.5 text-[10px] text-[#7a6547]">
                    {consultation.status}
                  </span>
                  <span className="text-[11px] text-[#8a7960]">
                    {formatDate(consultation.encounterDate)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {patientFormOpen && (
        <BTDoctorPatientForm
          open
          patient={patient}
          onClose={() => setPatientFormOpen(false)}
        />
      )}
      {recordFormOpen && (
        <BTDoctorRecordForm
          open
          patientId={patient.id}
          record={editingRecord}
          onClose={() => {
            setRecordFormOpen(false);
            setEditingRecord(null);
          }}
        />
      )}
    </div>
  );
}

export default BTDoctorPatientPage;
