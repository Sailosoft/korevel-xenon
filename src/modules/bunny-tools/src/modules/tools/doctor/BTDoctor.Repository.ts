import { btDataDB } from "../../../BTDataDatabase";
import type { BTCreateInput } from "../../../BTRepository";
import type {
  BTConsultation,
  BTConsultationStatus,
  BTHealthRecord,
  BTHealthRecordKind,
  BTHealthRecordStatus,
  BTHealthSex,
  BTPatient,
} from "../../../types/BTTypes";

export interface BTPatientInput {
  displayName: string;
  dateOfBirth?: string;
  sexAtBirth?: BTHealthSex;
  bloodType?: string;
  allergiesSummary?: string;
  notes?: string;
  color?: string;
}

export interface BTHealthRecordInput {
  kind: BTHealthRecordKind;
  title: string;
  details?: string;
  status?: BTHealthRecordStatus;
  recordedAt: string;
  source?: string;
  tags?: string[];
}

export interface BTConsultationInput {
  patientId: string;
  encounterDate: string;
  title: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  includedRecordIds: string[];
  includedChartSummary: boolean;
  deidentified: boolean;
  chartSnapshot?: string;
  status?: BTConsultationStatus;
  provider?: string;
  model?: string;
  agentId?: string;
  skillIds?: string[];
  searchTerms?: string[];
}

export async function btListPatients(
  includeArchived = false,
): Promise<BTPatient[]> {
  const patients = await btDataDB.patientsRepo.list();
  return patients
    .filter((patient) => includeArchived || patient.archived !== 1)
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export async function btGetPatient(
  id: string,
): Promise<BTPatient | undefined> {
  return btDataDB.patientsRepo.get(id);
}

export async function btCreatePatient(
  input: BTPatientInput,
): Promise<BTPatient> {
  return btDataDB.patientsRepo.create({
    ...input,
    archived: 0,
  } satisfies Omit<
    BTCreateInput<BTPatient>,
    "id" | "createdAt" | "updatedAt"
  >);
}

export async function btUpdatePatient(
  id: string,
  patch: Partial<BTPatientInput & { archived: 0 | 1 }>,
): Promise<BTPatient | undefined> {
  return btDataDB.patientsRepo.update(id, patch);
}

export async function btArchivePatient(
  id: string,
  archived: boolean,
): Promise<BTPatient | undefined> {
  return btDataDB.patientsRepo.update(id, { archived: archived ? 1 : 0 });
}

export async function btDeletePatientCascade(id: string): Promise<void> {
  await btDataDB.transaction(
    "rw",
    btDataDB.patients,
    btDataDB.healthRecords,
    btDataDB.consultations,
    async () => {
      await btDataDB.healthRecordsRepo.deleteWhere("patientId", id);
      await btDataDB.consultationsRepo.deleteWhere("patientId", id);
      await btDataDB.patientsRepo.delete(id);
    },
  );
}

export async function btListHealthRecords(
  patientId: string,
): Promise<BTHealthRecord[]> {
  const records = await btDataDB.healthRecordsRepo.listWhere(
    "patientId",
    patientId,
  );
  return records.sort((a, b) => {
    const byDate = b.recordedAt.localeCompare(a.recordedAt);
    return byDate !== 0 ? byDate : b.createdAt.localeCompare(a.createdAt);
  });
}

export async function btListAllHealthRecords(): Promise<BTHealthRecord[]> {
  return btDataDB.healthRecordsRepo.list();
}

export async function btCreateHealthRecord(
  patientId: string,
  input: BTHealthRecordInput,
): Promise<BTHealthRecord> {
  return btDataDB.healthRecordsRepo.create({
    patientId,
    ...input,
  });
}

export async function btUpdateHealthRecord(
  id: string,
  patch: Partial<BTHealthRecordInput>,
): Promise<BTHealthRecord | undefined> {
  return btDataDB.healthRecordsRepo.update(id, patch);
}

export async function btDeleteHealthRecord(id: string): Promise<void> {
  await btDataDB.healthRecordsRepo.delete(id);
}

export async function btListConsultations(
  patientId?: string,
): Promise<BTConsultation[]> {
  const consultations = patientId
    ? await btDataDB.consultationsRepo.listWhere("patientId", patientId)
    : await btDataDB.consultationsRepo.list();
  return consultations.sort((a, b) => {
    const byDate = b.encounterDate.localeCompare(a.encounterDate);
    return byDate !== 0 ? byDate : b.createdAt.localeCompare(a.createdAt);
  });
}

export async function btGetConsultation(
  id: string,
): Promise<BTConsultation | undefined> {
  return btDataDB.consultationsRepo.get(id);
}

export async function btCreateConsultation(
  input: BTConsultationInput,
): Promise<BTConsultation> {
  return btDataDB.consultationsRepo.create({
    ...input,
    status: input.status ?? "completed",
    skillIds: input.skillIds ?? [],
    searchTerms: input.searchTerms ?? [],
  });
}

export async function btUpdateConsultation(
  id: string,
  patch: Partial<BTConsultationInput>,
): Promise<BTConsultation | undefined> {
  return btDataDB.consultationsRepo.update(id, patch);
}

export async function btDeleteConsultation(id: string): Promise<void> {
  await btDataDB.consultationsRepo.delete(id);
}
