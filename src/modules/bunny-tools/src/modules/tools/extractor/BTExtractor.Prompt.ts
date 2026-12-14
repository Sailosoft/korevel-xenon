// BTExtractor.Prompt.ts — types + prompt for the Document Extractor.

import type { BTOutputSection } from "../../../types/BTTypes";

export type BTExtractorModeId =
  | "summarizer"
  | "timeline"
  | "eli5"
  | "key-facts"
  | "entities"
  | "study-questions";

export interface BTExtractorInput {
  document: string;
  mode: BTExtractorModeId;
}

export interface BTExtractorTimelineEvent {
  date: string;
  event: string;
}

export interface BTExtractorGlossaryTerm {
  term: string;
  explanation: string;
}

export interface BTExtractorOutput {
  mode: BTExtractorModeId;
  title: string;
  overview: string;
  sections: BTOutputSection[];
  timeline: BTExtractorTimelineEvent[];
  glossary: BTExtractorGlossaryTerm[];
}

export const BT_EXTRACTOR_BASE_SYSTEM = `You extract structured, faithful information from the provided document. Never invent facts that are not in the document. Preserve uncertainty and note when the document is ambiguous. Prefer compact, concrete output over filler.`;
