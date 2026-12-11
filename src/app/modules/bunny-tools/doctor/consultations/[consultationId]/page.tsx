"use client";

import { useParams } from "next/navigation";
import { BTDoctorConsultationDetailPage } from "@/src/modules/bunny-tools/src/modules/tools/doctor/BTDoctor.ConsultationDetail";

export default function BunnyToolsDoctorConsultationDetailRoute() {
  const params = useParams<{ consultationId: string }>();
  return (
    <BTDoctorConsultationDetailPage consultationId={params.consultationId} />
  );
}
