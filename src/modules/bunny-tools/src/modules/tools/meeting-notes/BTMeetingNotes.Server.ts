"use server";

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_MEETING_NOTES_SYSTEM,
  BT_MEETING_NOTES_TEMPLATE,
  type BTMeetingNotesInput,
  type BTMeetingNotesOutput,
} from "./BTMeetingNotes.Prompt";
import { BT_LIMITS } from "../../../btFunctions";

const stringArray = (description: string) => ({
  type: "array" as const,
  description,
  items: { type: "string" as const, description: "A single item." },
});

const MEETING_SCHEMA: HelixAISchemaOptions = {
  name: "bt_meeting_notes",
  description: "Meeting summary, decisions, and actionable items.",
  properties: {
    summary: { type: "string", description: "Short meeting summary." },
    decisions: stringArray("Decisions made in the meeting."),
    actionItems: {
      type: "array",
      description: "Concrete action items.",
      items: {
        type: "object",
        description: "One action item.",
        properties: {
          task: { type: "string", description: "Action to take." },
          owner: { type: "string", description: "Owner (empty when unknown)." },
          dueDate: { type: "string", description: "Due date (empty when unknown)." },
          priority: { type: "string", description: "Priority: high/medium/low." },
          context: { type: "string", description: "Relevant context or acceptance note." },
        },
      },
    },
    openQuestions: stringArray("Unresolved questions."),
    risks: stringArray("Risks or blockers mentioned."),
    followUp: { type: "string", description: "Suggested follow-up or recap message." },
  },
};

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
    : [];
}

export async function btRunMeetingNotes(
  input: BTMeetingNotesInput,
  context?: BTRunContext,
): Promise<BTMeetingNotesOutput> {
  if (!input.notes.trim()) throw new Error("Paste the meeting notes or transcript.");
  const notes = input.notes.slice(0, BT_LIMITS.heavyTextField);

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_MEETING_NOTES_SYSTEM,
      template: BT_MEETING_NOTES_TEMPLATE,
      input: {
        title: input.title,
        date: input.date,
        attendees: input.attendees,
        context: input.context,
        notes,
      },
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: MEETING_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 5500,
    });

    return {
      summary: toText(result.summary),
      decisions: toArray(result.decisions).slice(0, 30),
      actionItems: Array.isArray(result.actionItems)
        ? (result.actionItems as Array<Record<string, unknown>>)
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              task: toText(item.task),
              owner: toText(item.owner) || undefined,
              dueDate: toText(item.dueDate) || undefined,
              priority: toText(item.priority) || undefined,
              context: toText(item.context) || undefined,
            }))
            .filter((item) => item.task.length > 0)
            .slice(0, BT_LIMITS.meetingActionItems)
        : [],
      openQuestions: toArray(result.openQuestions).slice(0, 25),
      risks: toArray(result.risks).slice(0, 25),
      followUp: toText(result.followUp),
    };
  } catch (error) {
    throw btNormalizeToolError("meeting-notes", error);
  }
}
