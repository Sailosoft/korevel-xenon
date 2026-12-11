"use client";

import { useParams } from "next/navigation";
import { BTDoctorConsultationPage } from "@/src/modules/bunny-tools/src/modules/tools/doctor/BTDoctor.Consultation";

export default function BunnyToolsDoctorConsultationRoute() {
  const params = useParams<{ patientId: string }>();
  return <BTDoctorConsultationPage patientId={params.patientId} />;
}
