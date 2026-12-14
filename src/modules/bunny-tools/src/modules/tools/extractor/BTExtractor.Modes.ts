// BTExtractor.Modes.ts — expandable registry of extractor modes. Add a mode
// by adding an entry here; the server action and UI pick it up automatically.

import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTOutputSection, BTOutputContentType } from "../../../types/BTTypes";
import type {
  BTExtractorGlossaryTerm,
  BTExtractorModeId,
  BTExtractorOutput,
  BTExtractorTimelineEvent,
} from "./BTExtractor.Prompt";

export interface BTExtractorModeDefinition {
  id: BTExtractorModeId;
  label: string;
  description: string;
  system: string;
  template: string;
  schema: HelixAISchemaOptions;
  maxToken: number;
  normalize?: (result: Record<string, unknown>) => Omit<BTExtractorOutput, "mode">;
}

const COMMON_SCHEMA_PROPERTIES = {
  title: { type: "string" as const, description: "Short result title." },
  overview: {
    type: "string" as const,
    description: "A short overview or summary of the extracted result.",
  },
  sections: {
    type: "array" as const,
    description: "Structured result sections.",
    items: {
      type: "object" as const,
      description: "One result section.",
      properties: {
        title: { type: "string" as const, description: "Section title." },
        content: {
          type: "string" as const,
          description: "Section content (markdown or newline-separated items).",
        },
        contentType: {
          type: "string" as const,
          description: "One of: markdown, list, bubble.",
        },
      },
    },
  },
  timeline: {
    type: "array" as const,
    description: "Chronological events (timeline mode).",
    items: {
      type: "object" as const,
      description: "One timeline event.",
      properties: {
        date: { type: "string" as const, description: "Date or period label." },
        event: { type: "string" as const, description: "What happened." },
      },
    },
  },
  glossary: {
    type: "array" as const,
    description: "Jargon terms and plain-language explanations (ELI5 mode).",
    items: {
      type: "object" as const,
      description: "One glossary term.",
      properties: {
        term: { type: "string" as const, description: "Jargon term." },
        explanation: {
          type: "string" as const,
          description: "Plain-language explanation.",
        },
      },
    },
  },
};

function makeSchema(name: string, description: string): HelixAISchemaOptions {
  return { name, description, properties: COMMON_SCHEMA_PROPERTIES };
}

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function btNormalizeExtractorResult(
  result: Record<string, unknown>,
): Omit<BTExtractorOutput, "mode"> {
  const allowed: BTOutputContentType[] = ["markdown", "bubble", "list", "json"];
  const sections: BTOutputSection[] = Array.isArray(result.sections)
    ? (result.sections as Array<Record<string, unknown>>)
        .filter((item) => item && typeof item === "object")
        .map((item) => ({
          title: toText(item.title) || "Section",
          content: toText(item.content),
          contentType: allowed.includes(item.contentType as BTOutputContentType)
            ? (item.contentType as BTOutputContentType)
            : "markdown",
        }))
        .filter((section) => section.content.length > 0)
    : [];

  const timeline: BTExtractorTimelineEvent[] = Array.isArray(result.timeline)
    ? (result.timeline as Array<Record<string, unknown>>)
        .filter((item) => item && typeof item === "object")
        .map((item) => ({
          date: toText(item.date),
          event: toText(item.event),
        }))
        .filter((item) => item.event.length > 0)
    : [];

  const glossary: BTExtractorGlossaryTerm[] = Array.isArray(result.glossary)
    ? (result.glossary as Array<Record<string, unknown>>)
        .filter((item) => item && typeof item === "object")
        .map((item) => ({
          term: toText(item.term),
          explanation: toText(item.explanation),
        }))
        .filter((item) => item.term.length > 0)
    : [];

  return {
    title: toText(result.title) || "Extraction",
    overview: toText(result.overview),
    sections,
    timeline,
    glossary,
  };
}

export const BT_EXTRACTOR_MODES: BTExtractorModeDefinition[] = [
  {
    id: "summarizer",
    label: "Summarizer",
    description: "Concise summary plus the key points of the document.",
    system:
      "You are an expert summarizer. Produce a tight, faithful summary and a short list of key points without adding outside information.",
    template: `Summarize the document provided below. Return a title, overview summary, and structured sections for Key points, Important details, and Caveats/uncertainties.`,
    schema: makeSchema("bt_extractor_summary", "Document summary and key points."),
    maxToken: 4500,
  },
  {
    id: "timeline",
    label: "Timeline Extractor",
    description: "Extract dates and events into a chronological timeline.",
    system:
      "You extract a chronological timeline from the document. Only include dates/periods supported by the document; preserve relative ordering and mark approximate dates.",
    template: `Extract every dated or sequenced event from the document below. Populate the timeline array with date and event fields in chronological order. Use sections for any undated phases or context.`,
    schema: makeSchema("bt_extractor_timeline", "Chronological timeline of events."),
    maxToken: 5000,
  },
  {
    id: "eli5",
    label: "ELI5 Jargon Translator",
    description: "Translate jargon and complex ideas into plain language.",
    system:
      "You translate jargon and complex concepts into plain language for a smart beginner (ELI5). Keep explanations accurate, short, and concrete.",
    template: `Find the jargon, acronyms, and complex ideas in the document below. Populate glossary with each term and a plain-language explanation. Use sections for a plain-language overview of the main idea.`,
    schema: makeSchema("bt_extractor_eli5", "Jargon glossary and plain-language translation."),
    maxToken: 4500,
  },
  {
    id: "key-facts",
    label: "Key Facts",
    description: "Extract verifiable facts, figures, and claims.",
    system:
      "You extract verifiable facts, figures, dates, and claims from a document. Separate facts stated by the document from claims needing verification. Never invent numbers.",
    template: `Extract the key facts from the document below. Use sections for Facts & figures, Claims & assertions, and Open questions or gaps.`,
    schema: makeSchema("bt_extractor_key_facts", "Key facts, figures, and claims."),
    maxToken: 4500,
  },
  {
    id: "entities",
    label: "Entities & Relationships",
    description: "List people, organizations, places, and how they relate.",
    system:
      "You extract named entities and their relationships from a document. Group entities by type and describe relationships strictly based on the text.",
    template: `Extract entities from the document below. Use sections for People, Organizations, Places, Products/Systems, and Relationships (A — relationship — B).`,
    schema: makeSchema("bt_extractor_entities", "Entities and relationships extracted from a document."),
    maxToken: 5000,
  },
  {
    id: "study-questions",
    label: "Study Questions",
    description: "Generate questions and answers from the document.",
    system:
      "You create study questions and answers strictly grounded in the document. Questions should test comprehension, recall, and application, with concise answers.",
    template: `Create study questions from the document below. Use sections for Recall questions, Comprehension questions, and Application questions. Each section content should list question and answer pairs.`,
    schema: makeSchema("bt_extractor_study_questions", "Study questions with answers."),
    maxToken: 5000,
  },
];

export function btExtractorMode(id: string): BTExtractorModeDefinition {
  return BT_EXTRACTOR_MODES.find((mode) => mode.id === id) ?? BT_EXTRACTOR_MODES[0];
}
