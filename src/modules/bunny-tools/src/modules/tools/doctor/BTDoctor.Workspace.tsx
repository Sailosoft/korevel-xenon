"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Activity,
  ArrowRight,
  CalendarClock,
  ClipboardList,
  Loader2,
  Plus,
  Search,
  Stethoscope,
  Users,
} from "lucide-react";
import { BTButton } from "../../shared/BTForm";
import {
  btIsActiveRecord,
  btPatientAge,
  btPatientAvatarClass,
  btPatientInitials,
  btPatientMeta,
} from "./BTDoctor.Functions";
import {
  btListAllHealthRecords,
  btListConsultations,
  btListPatients,
} from "./BTDoctor.Repository";
import { BTDoctorPatientForm } from "./BTDoctor.PatientForm";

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

export function BTDoctorWorkspace() {
  const patients = useLiveQuery(() => btListPatients(), []);
  const records = useLiveQuery(() => btListAllHealthRecords(), []);
  const consultations = useLiveQuery(() => btListConsultations(), []);
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const loading =
    patients === undefined ||
    records === undefined ||
    consultations === undefined;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (patients ?? []).filter(
      (patient) =>
        term.length === 0 || patient.displayName.toLowerCase().includes(term),
    );
  }, [patients, query]);

  const patientById = useMemo(
    () => new Map((patients ?? []).map((patient) => [patient.id, patient])),
    [patients],
  );
  const activePatientIds = useMemo(
    () => new Set((patients ?? []).map((patient) => patient.id)),
    [patients],
  );

  const recent = (consultations ?? [])
    .filter((consultation) => activePatientIds.has(consultation.patientId))
    .slice(0, 6);
  const activeConsultations = (consultations ?? []).filter((consultation) =>
    activePatientIds.has(consultation.patientId),
  );
  const activeConditions = (records ?? []).filter(
    (record) =>
      activePatientIds.has(record.patientId) &&
      record.kind === "condition" &&
      btIsActiveRecord(record),
  ).length;

  const recordsFor = (patientId: string) =>
    (records ?? []).filter((record) => record.patientId === patientId);

  const consultationsFor = (patientId: string) =>
    (consultations ?? []).filter(
      (consultation) => consultation.patientId === patientId,
    );

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-amber-300 text-[#2a2118] shadow-sm">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-[#2a2118]">
                Health Records
              </h1>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
                local only
              </span>
            </div>
            <p className="mt-1 max-w-2xl text-sm text-[#8a7960]">
              Separate patient charts, an EMR-style timeline, and AI-assisted
              consultation notes. Records stay in this browser.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/modules/bunny-tools/doctor/consultations"
            className="flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-3 py-2 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
          >
            <ClipboardList className="h-3.5 w-3.5" />
            All consultations
          </Link>
          <BTButton onClick={() => setFormOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            New patient
          </BTButton>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="bt-card flex items-center gap-3 p-4">
          <Users className="h-5 w-5 text-amber-600" />
          <div>
            <p className="text-lg font-bold text-[#2a2118]">
              {loading ? "…" : (patients ?? []).length}
            </p>
            <p className="text-[11px] text-[#8a7960]">Patient charts</p>
          </div>
        </div>
        <div className="bt-card flex items-center gap-3 p-4">
          <Activity className="h-5 w-5 text-emerald-600" />
          <div>
            <p className="text-lg font-bold text-[#2a2118]">
              {loading ? "…" : activeConditions}
            </p>
            <p className="text-[11px] text-[#8a7960]">Active conditions</p>
          </div>
        </div>
        <div className="bt-card flex items-center gap-3 p-4">
          <CalendarClock className="h-5 w-5 text-sky-600" />
          <div>
            <p className="text-lg font-bold text-[#2a2118]">
              {loading ? "…" : activeConsultations.length}
            </p>
            <p className="text-[11px] text-[#8a7960]">Consultations saved</p>
          </div>
        </div>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b9a88c]" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search patients…"
          className="bt-focus w-full rounded-xl border border-[#ece2d0] bg-white py-2 pl-9 pr-3 text-sm text-[#2a2118]"
        />
      </div>

      {loading ? (
        <div className="flex min-h-48 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ece2d0] bg-white p-12 text-center">
          <p className="text-sm font-medium text-[#5a4630]">
            {(patients ?? []).length === 0
              ? "No patient charts yet"
              : "No patient matches that search"}
          </p>
          <p className="mt-1 text-xs text-[#8a7960]">
            {(patients ?? []).length === 0
              ? "Create a chart for yourself or a family member to separate records."
              : "Try a different name."}
          </p>
          {(patients ?? []).length === 0 && (
            <div className="mt-4 flex justify-center">
              <BTButton onClick={() => setFormOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                New patient
              </BTButton>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((patient) => {
            const patientRecords = recordsFor(patient.id);
            const conditions = patientRecords.filter(
              (record) =>
                record.kind === "condition" && btIsActiveRecord(record),
            );
            const allergies = patientRecords.filter(
              (record) =>
                record.kind === "allergy" && btIsActiveRecord(record),
            );
            const patientConsultations = consultationsFor(patient.id);
            const last = patientConsultations[0];
            const age = btPatientAge(patient.dateOfBirth);
            return (
              <div
                key={patient.id}
                className="bt-card bt-tool-card flex flex-col gap-3 p-4"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold ${btPatientAvatarClass(patient.color)}`}
                  >
                    {btPatientInitials(patient.displayName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/modules/bunny-tools/doctor/patients/${patient.id}`}
                      className="block truncate text-sm font-semibold text-[#2a2118] hover:underline"
                    >
                      {patient.displayName}
                    </Link>
                    <p className="text-[11px] text-[#8a7960]">
                      {btPatientMeta(patient) ||
                        (age === null ? "No demographics yet" : "")}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  <span className="rounded-full bg-[#f1e8d8] px-2 py-0.5 text-[#7a6547]">
                    {conditions.length}{" "}
                    {conditions.length === 1 ? "condition" : "conditions"}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">
                    {allergies.length}{" "}
                    {allergies.length === 1 ? "allergy" : "allergies"}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-800">
                    {patientConsultations.length}{" "}
                    {patientConsultations.length === 1 ? "consult" : "consults"}
                  </span>
                </div>

                <p className="text-[11px] text-[#8a7960]">
                  {last
                    ? `Last consultation ${formatDate(last.encounterDate)}`
                    : "No consultations yet"}
                </p>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#f1e8d8] pt-3">
                  <Link
                    href={`/modules/bunny-tools/doctor/patients/${patient.id}`}
                    className="flex items-center gap-1 text-[11px] font-medium text-amber-700 hover:underline"
                  >
                    Open chart
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                  <Link
                    href={`/modules/bunny-tools/doctor/patients/${patient.id}/consult`}
                    className="rounded-lg bg-amber-500 px-2.5 py-1.5 text-[11px] font-semibold text-[#2a2118] hover:bg-amber-400"
                  >
                    New consultation
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {recent.length > 0 && (
        <section className="bt-card">
          <div className="bt-card-header flex items-center justify-between text-sm">
            Recent consultations
            <Link
              href="/modules/bunny-tools/doctor/consultations"
              className="text-[11px] font-medium text-amber-700 hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="flex flex-col divide-y divide-[#f1e8d8]">
            {recent.map((consultation) => {
              const patient = patientById.get(consultation.patientId);
              return (
                <Link
                  key={consultation.id}
                  href={`/modules/bunny-tools/doctor/consultations/${consultation.id}`}
                  className="flex flex-wrap items-center gap-3 px-4 py-2.5 hover:bg-amber-50"
                >
                  <CalendarClock className="h-4 w-4 flex-shrink-0 text-amber-600" />
                  <span className="min-w-0 flex-1 truncate text-xs font-medium text-[#2a2118]">
                    {consultation.title}
                  </span>
                  <span className="text-[11px] text-[#8a7960]">
                    {patient?.displayName ?? "Unknown patient"} ·{" "}
                    {formatDate(consultation.encounterDate)}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {formOpen && (
        <BTDoctorPatientForm
          open
          onClose={() => setFormOpen(false)}
        />
      )}
    </div>
  );
}

export default BTDoctorWorkspace;
