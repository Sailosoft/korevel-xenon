"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeft,
  CalendarClock,
  ClipboardList,
  Loader2,
  Plus,
  Search,
  Stethoscope,
} from "lucide-react";
import { BTButton } from "../../shared/BTForm";
import {
  btListConsultations,
  btListPatients,
} from "./BTDoctor.Repository";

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

export function BTDoctorConsultationsPage() {
  const router = useRouter();
  const consultations = useLiveQuery(() => btListConsultations(), []);
  const patients = useLiveQuery(() => btListPatients(), []);
  const [query, setQuery] = useState("");
  const [patientFilter, setPatientFilter] = useState("all");
  const [newPatientId, setNewPatientId] = useState("");

  const patientById = useMemo(
    () => new Map((patients ?? []).map((patient) => [patient.id, patient])),
    [patients],
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (consultations ?? []).filter((consultation) => {
      const matchesPatient =
        patientFilter === "all" || consultation.patientId === patientFilter;
      const matchesQuery =
        term.length === 0 ||
        consultation.title.toLowerCase().includes(term) ||
        (consultation.searchTerms ?? []).some((item) =>
          item.toLowerCase().includes(term),
        );
      return matchesPatient && matchesQuery;
    });
  }, [consultations, patientFilter, query]);

  const loading = consultations === undefined || patients === undefined;

  return (
    <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/modules/bunny-tools/doctor"
          className="flex items-center gap-1 text-xs font-medium text-[#7a6547] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Patients
        </Link>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (newPatientId) {
              router.push(
                `/modules/bunny-tools/doctor/patients/${newPatientId}/consult`,
              );
            }
          }}
        >
          <select
            value={newPatientId}
            onChange={(event) => setNewPatientId(event.target.value)}
            className="bt-focus rounded-lg border border-[#ece2d0] bg-white px-3 py-2 text-xs text-[#2a2118]"
          >
            <option value="">Select patient…</option>
            {(patients ?? []).map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.displayName}
              </option>
            ))}
          </select>
          <BTButton type="submit" disabled={!newPatientId}>
            <Plus className="h-3.5 w-3.5" />
            New consultation
          </BTButton>
        </form>
      </div>

      <header className="flex items-start gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-300 to-emerald-300 text-[#2a2118] shadow-sm">
          <ClipboardList className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#2a2118]">Consultations</h1>
          <p className="mt-1 text-sm text-[#8a7960]">
            Every saved consultation note, across patient charts.
          </p>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#ece2d0] bg-white p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b9a88c]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search consultation titles or keywords…"
            className="bt-focus w-full rounded-xl border border-[#ece2d0] bg-[#fbf7ef] py-2 pl-9 pr-3 text-sm text-[#2a2118]"
          />
        </div>
        <select
          value={patientFilter}
          onChange={(event) => setPatientFilter(event.target.value)}
          className="bt-focus rounded-xl border border-[#ece2d0] bg-white px-3 py-2 text-sm text-[#2a2118]"
        >
          <option value="all">All patients</option>
          {(patients ?? []).map((patient) => (
            <option key={patient.id} value={patient.id}>
              {patient.displayName}
            </option>
          ))}
        </select>
        <span className="text-xs text-[#8a7960]">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            `${filtered.length} of ${(consultations ?? []).length}`
          )}
        </span>
      </div>

      {loading ? (
        <div className="flex min-h-48 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#ece2d0] bg-white p-12 text-center">
          <Stethoscope className="mx-auto h-7 w-7 text-amber-500" />
          <p className="mt-2 text-sm font-medium text-[#5a4630]">
            No consultations found
          </p>
          <p className="mt-1 text-xs text-[#8a7960]">
            Open a patient chart to start the first consultation.
          </p>
          <Link
            href="/modules/bunny-tools/doctor"
            className="mt-3 inline-block text-xs font-medium text-amber-700 hover:underline"
          >
            Go to patients
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((consultation) => {
            const patient = patientById.get(consultation.patientId);
            return (
              <Link
                key={consultation.id}
                href={`/modules/bunny-tools/doctor/consultations/${consultation.id}`}
                className="bt-card flex flex-wrap items-center gap-3 px-4 py-3 hover:border-amber-300"
              >
                <CalendarClock className="h-5 w-5 flex-shrink-0 text-amber-600" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#2a2118]">
                    {consultation.title}
                  </p>
                  <p className="text-[11px] text-[#8a7960]">
                    {patient?.displayName ?? "Unknown patient"} ·{" "}
                    {formatDate(consultation.encounterDate)}
                    {consultation.searchTerms.length > 0
                      ? ` · ${consultation.searchTerms.slice(0, 3).join(", ")}`
                      : ""}
                  </p>
                </div>
                <span className="rounded-full bg-[#f1e8d8] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#7a6547]">
                  {consultation.status}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default BTDoctorConsultationsPage;
