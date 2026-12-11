"use client";

import { useParams } from "next/navigation";
import { BTDoctorPatientPage } from "@/src/modules/bunny-tools/src/modules/tools/doctor/BTDoctor.Patient";

export default function BunnyToolsDoctorPatientRoute() {
  const params = useParams<{ patientId: string }>();
  return <BTDoctorPatientPage patientId={params.patientId} />;
}
