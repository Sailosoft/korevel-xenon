import type {
  BTHealthRecord,
  BTHealthRecordKind,
  BTHealthRecordStatus,
  BTPatient,
} from "../../../types/BTTypes";
import type { BTDoctorFinding, BTDoctorOutput } from "./BTDoctor.Prompt";

export const BT_HEALTH_AI_CONSENT_KEY = "bt-health-ai-consent-v1";

export const BT_HEALTH_RECORD_KIND_OPTIONS: Array<{
  value: BTHealthRecordKind;
  label: string;
}> = [
  { value: "condition", label: "Condition" },
  { value: "medication", label: "Medication" },
  { value: "allergy", label: "Allergy" },
  { value: "immunization", label: "Immunization" },
  { value: "vital", label: "Vital" },
  { value: "lab", label: "Lab result" },
  { value: "procedure", label: "Procedure" },
  { value: "family-history", label: "Family history" },
  { value: "note", label: "Note" },
  { value: "document", label: "Document" },
];

export const BT_HEALTH_RECORD_STATUS_OPTIONS: Array<{
  value: BTHealthRecordStatus;
  label: string;
}> = [
  { value: "active", label: "Active" },
  { value: "resolved", label: "Resolved" },
  { value: "historical", label: "Historical" },
  { value: "unknown", label: "Unknown" },
];

export const BT_HEALTH_SEX_OPTIONS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "intersex", label: "Intersex" },
  { value: "unknown", label: "Unknown" },
] as const;

export const BT_HEALTH_COLORS = [
  "amber",
  "emerald",
  "sky",
  "violet",
  "rose",
  "teal",
] as const;

export type BTHealthColor = (typeof BT_HEALTH_COLORS)[number];

export const BT_HEALTH_AVATAR_CLASSES: Record<string, string> = {
  amber: "bg-amber-100 text-amber-800",
  emerald: "bg-emerald-100 text-emerald-800",
  sky: "bg-sky-100 text-sky-800",
  violet: "bg-violet-100 text-violet-800",
  rose: "bg-rose-100 text-rose-800",
  teal: "bg-teal-100 text-teal-800",
};

export function btHealthRecordKindLabel(kind: BTHealthRecordKind): string {
  return (
    BT_HEALTH_RECORD_KIND_OPTIONS.find((option) => option.value === kind)
      ?.label ?? kind
  );
}

export function btHealthRecordStatusLabel(
  status?: BTHealthRecordStatus,
): string {
  if (!status) return "";
  return (
    BT_HEALTH_RECORD_STATUS_OPTIONS.find((option) => option.value === status)
      ?.label ?? status
  );
}

export function btTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function btPatientAge(dateOfBirth?: string): number | null {
  if (!dateOfBirth) return null;
  const birth = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDelta = now.getMonth() - birth.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && now.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 && age < 130 ? age : null;
}

export function btPatientInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function btPatientMeta(patient: BTPatient): string {
  const meta: string[] = [];
  const age = btPatientAge(patient.dateOfBirth);
  if (age !== null) meta.push(`${age}y`);
  if (patient.sexAtBirth && patient.sexAtBirth !== "unknown") {
    meta.push(
      patient.sexAtBirth.charAt(0).toUpperCase() + patient.sexAtBirth.slice(1),
    );
  }
  if (patient.bloodType) meta.push(patient.bloodType);
  return meta.join(" · ");
}

export function btPatientAvatarClass(color?: string): string {
  return BT_HEALTH_AVATAR_CLASSES[color ?? "amber"] ?? BT_HEALTH_AVATAR_CLASSES.amber;
}

export function btIsActiveRecord(record: BTHealthRecord): boolean {
  return record.status !== "resolved" && record.status !== "historical";
}

export function btGroupRecordsByKind(
  records: BTHealthRecord[],
): Array<{ kind: BTHealthRecordKind; records: BTHealthRecord[] }> {
  return BT_HEALTH_RECORD_KIND_OPTIONS.map((option) => ({
    kind: option.value,
    records: records.filter((record) => record.kind === option.value),
  })).filter((group) => group.records.length > 0);
}

export function btRedactText(text: string, patient: BTPatient): string {
  let next = text;
  const name = patient.displayName.trim();
  if (name.length > 1) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    next = next.replace(new RegExp(`\\b${escaped}\\b`, "gi"), "[patient]");
  }
  if (patient.dateOfBirth) {
    next = next.split(patient.dateOfBirth).join("[date]");
  }
  return next;
}

export interface BTChartContextOptions {
  deidentified: boolean;
  includeSummary: boolean;
}

function recordLine(record: BTHealthRecord): string {
  const status = record.status ? ` (${btHealthRecordStatusLabel(record.status)})` : "";
  return `- ${record.title}${status}${record.recordedAt ? ` — ${record.recordedAt}` : ""}`;
}

export function btBuildChartSummary(
  patient: BTPatient,
  records: BTHealthRecord[],
  options: BTChartContextOptions,
): string {
  if (!options.includeSummary) return "";
  const lines: string[] = [];
  const age = btPatientAge(patient.dateOfBirth);
  if (!options.deidentified) {
    lines.push(`Name: ${patient.displayName}`);
    if (patient.dateOfBirth) lines.push(`Date of birth: ${patient.dateOfBirth}`);
  }
  if (age !== null) lines.push(`Age: ${age}`);
  if (patient.sexAtBirth) lines.push(`Sex at birth: ${patient.sexAtBirth}`);
  if (patient.bloodType) lines.push(`Blood type: ${patient.bloodType}`);
  if (patient.allergiesSummary?.trim()) {
    lines.push(`Allergy summary: ${patient.allergiesSummary.trim()}`);
  }

  const active = records.filter(btIsActiveRecord);
  const groups: Array<[BTHealthRecordKind, string]> = [
    ["condition", "Conditions"],
    ["allergy", "Allergies"],
    ["medication", "Medications"],
    ["immunization", "Immunizations"],
  ];
  for (const [kind, label] of groups) {
    const group = kind === "immunization"
      ? records.filter((record) => record.kind === kind)
      : active.filter((record) => record.kind === kind);
    if (group.length === 0) continue;
    lines.push(`${label}:`);
    for (const record of group) lines.push(recordLine(record));
  }

  const context = lines.join("\n").trim();
  return options.deidentified ? btRedactText(context, patient) : context;
}

export function btBuildSelectedRecordsBlock(
  patient: BTPatient,
  records: BTHealthRecord[],
  deidentified: boolean,
): string {
  if (records.length === 0) return "";
  const blocks = records.map((record) => {
    const status = record.status
      ? ` · ${btHealthRecordStatusLabel(record.status)}`
      : "";
    const source = record.source ? ` · source: ${record.source}` : "";
    const details = record.details?.trim() ? `\n${record.details.trim()}` : "";
    return `### ${btHealthRecordKindLabel(record.kind)}: ${record.title} (${record.recordedAt}${status}${source})${details}`;
  });
  const text = blocks.join("\n\n");
  return deidentified ? btRedactText(text, patient) : text;
}

export function btBuildConsultationChartSnapshot(
  patient: BTPatient,
  records: BTHealthRecord[],
  options: BTChartContextOptions,
): string {
  const blocks = [
    btBuildChartSummary(patient, records, options),
    btBuildSelectedRecordsBlock(patient, records, options.deidentified),
  ].filter((block) => block.trim().length > 0);
  return blocks.join("\n\n");
}

export function btFindingKeywords(finding: BTDoctorFinding): string[] {
  const keywords = finding.keywords
    .map((keyword) => keyword.trim())
    .filter((keyword) => keyword.length > 0);
  if (keywords.length > 0) return keywords;
  return finding.title.trim() ? [finding.title.trim()] : [];
}

function uniqueStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const text = value.trim();
    const key = text.toLowerCase();
    if (!text || seen.has(key)) continue;
    seen.add(key);
    result.push(text);
  }
  return result;
}

export function btDoctorSearchTerms(output: BTDoctorOutput): string[] {
  return uniqueStrings([
    ...output.searchTerms,
    ...output.findings.flatMap(btFindingKeywords),
  ]).slice(0, 24);
}

export function btConsultationTitle(
  patient: BTPatient,
  concern: string,
  date: string,
): string {
  const trimmed = concern.trim();
  return trimmed ? trimmed.slice(0, 80) : `${patient.displayName} — ${date}`;
}

export function btConsultationSavedSnapshot(
  consultation: { title: string; encounterDate: string; output: Record<string, unknown> },
): Record<string, unknown> & { title: string; encounterDate: string } {
  return {
    ...consultation.output,
    title: consultation.title,
    encounterDate: consultation.encounterDate,
  };
}
