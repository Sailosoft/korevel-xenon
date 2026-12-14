// BTMeetingNotes.Prompt.ts — types + prompt for Meeting Notes to Action Items.

export interface BTMeetingNotesInput {
  title: string;
  date: string;
  attendees: string;
  notes: string;
  context: string;
}

export interface BTMeetingActionItem {
  task: string;
  owner?: string;
  dueDate?: string;
  priority?: string;
  context?: string;
}

export interface BTMeetingNotesOutput {
  summary: string;
  decisions: string[];
  actionItems: BTMeetingActionItem[];
  openQuestions: string[];
  risks: string[];
  followUp: string;
}

export const BT_MEETING_NOTES_SYSTEM = `You turn meeting notes or transcripts into clear decisions and action items. Do not invent owners or dates that are not present; leave them blank when unknown. Keep actions concrete and verifiable. Separate decisions from discussion, and flag unresolved questions and risks.`;

export const BT_MEETING_NOTES_TEMPLATE = `Extract decisions and action items from these meeting notes.

Meeting: {{title}}
Date: {{date}}
Attendees: {{attendees}}
Context: {{context}}

Notes / transcript:
{{notes}}

Return a summary, decisions, action items (task, optional owner, optional dueDate, priority, context), open questions, risks, and a short follow-up suggestion.`;
