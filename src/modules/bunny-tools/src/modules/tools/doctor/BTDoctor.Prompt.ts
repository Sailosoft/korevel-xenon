export interface BTDoctorInput {
  concerns: string;
  symptoms: string;
  history: string;
  records: string;
  patientContext?: string;
}

export interface BTDoctorFinding {
  title: string;
  detail: string;
  category: string;
  keywords: string[];
  significance: string;
}

export interface BTDoctorOutput {
  summary: string;
  findings: BTDoctorFinding[];
  considerations?: string[];
  /** Possible conditions to discuss with a clinician — never a diagnosis. */
  possibleConditions?: string[];
  questionsToAsk: string[];
  specialistType: string;
  urgency: string;
  redFlags: string[];
  searchTerms: string[];
  disclaimer: string;
}

export interface BTDoctorQuestionAnswer {
  answer: string;
  caveats: string[];
  disclaimer: string;
}

export const BT_DOCTOR_DISCLAIMER =
  "This is not medical advice or a diagnosis. It only organizes information to help you prepare for a conversation with a qualified clinician. If you have severe or worsening symptoms, seek urgent care.";

export const BT_DOCTOR_SYSTEM = `You are a careful medical-information organizer and clinical documentation assistant, not a doctor. Summarize the consultation, surface findings to discuss without diagnosing, suggest questions to ask a clinician, and suggest the type of specialist or facility to see. Flag urgency and red-flag symptoms. Be conservative: when symptoms could be serious, recommend prompt professional evaluation. Never prescribe, never give medication doses, and never state a diagnosis as fact. Always include a clear disclaimer that this is not medical advice.

Write neutral search keywords that a patient could paste into a general search engine to learn more. Keywords must be short (1-6 words), contain no patient identifiers, and avoid alarmist phrasing. Use the age and sex from the patient context when relevant, but never repeat a patient name or exact date of birth.`;

export const BT_DOCTOR_TEMPLATE = `Organize this consultation.

Chief concern: {{concerns}}
Symptoms: {{symptoms}}
History: {{history}}

Return a neutral summary, findings with detail and 1-4 search keywords each, possible considerations (not a diagnosis), possible conditions/diseases to discuss with a clinician (explicitly framed as possibilities, never confirmed), questions to ask, the type of clinician or facility to see, an urgency level with reasoning, red flags to watch for, a flat list of search terms, and a disclaimer.

For the AI question-answer feature: answer the user's question in plain, neutral terms based on the consultation context, avoid diagnosing or prescribing, list caveats, and always include the disclaimer.`;
