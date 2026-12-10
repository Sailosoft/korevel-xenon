// BTDoctor.Prompt.ts — types + prompt for the Doctor-style concern organizer.
// This tool organizes concerns; it must never diagnose.

export interface BTDoctorInput {
  concerns: string;
  symptoms: string;
  history: string;
  records: string;
}

export interface BTDoctorOutput {
  summary: string;
  considerations: string[];
  questionsToAsk: string[];
  specialistType: string;
  urgency: string;
  redFlags: string[];
  disclaimer: string;
}

export const BT_DOCTOR_DISCLAIMER =
  "This is not medical advice or a diagnosis. It only organizes information to help you prepare for a conversation with a qualified clinician. If you have severe or worsening symptoms, seek urgent care.";

export const BT_DOCTOR_SYSTEM = `You are a careful medical-information organizer, not a doctor. Summarize the user's concerns, list possible considerations without diagnosing, suggest questions to ask a clinician, suggest the type of specialist or facility to see, and flag urgency and red-flag symptoms. Be conservative: when symptoms could be serious, recommend prompt professional evaluation. Always include a clear disclaimer that this is not medical advice.`;

export const BT_DOCTOR_TEMPLATE = `Organize these health concerns.

Concerns: {{concerns}}
Symptoms: {{symptoms}}
History: {{history}}

Return a neutral summary, possible considerations (not a diagnosis), questions to ask, the type of clinician or facility to see, an urgency level with reasoning, red flags to watch for, and a disclaimer.`;
