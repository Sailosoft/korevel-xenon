"use client";

import { useState } from "react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTSaveBar } from "../../shared/BTSaveBar";
import {
  BTField,
  BTRunButton,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_MEETING_NOTES_TEMPLATE,
  type BTMeetingNotesInput,
  type BTMeetingNotesOutput,
} from "./BTMeetingNotes.Prompt";
import { btRunMeetingNotes } from "./BTMeetingNotes.Server";
import { BTMeetingNotesOutputView } from "./BTMeetingNotes.Output";

const TOOL = btGetTool("meeting-notes")!;

const EMPTY: BTMeetingNotesInput = {
  title: "",
  date: "",
  attendees: "",
  notes: "",
  context: "",
};

export function BTMeetingNotesComponent() {
  const [input, setInput] = useState<BTMeetingNotesInput>(EMPTY);
  const [output, setOutput] = useState<BTMeetingNotesOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_MEETING_NOTES_TEMPLATE, [
    "title",
    "date",
    "attendees",
    "notes",
    "context",
  ]);

  const set = (patch: Partial<BTMeetingNotesInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunMeetingNotes(input, ctx.context));
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  return (
    <BTToolLayout
      tool={TOOL}
      contextBar={
        <BTToolContextBar
          state={ctx}
          supportsAgent={TOOL.supportsAgent}
          supportsSkills={TOOL.supportsSkills}
          supportsVariables={TOOL.supportsVariables}
        />
      }
      error={error}
      onDismissError={() => setError(null)}
      onRetry={run}
      input={
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Meeting title">
              <BTTextInput
                value={input.title}
                onChange={(event) => set({ title: event.target.value })}
                placeholder="e.g. Weekly product sync"
              />
            </BTField>
            <BTField label="Date">
              <BTTextInput
                type="date"
                value={input.date}
                onChange={(event) => set({ date: event.target.value })}
              />
            </BTField>
          </div>
          <BTField label="Attendees">
            <BTTextInput
              value={input.attendees}
              onChange={(event) => set({ attendees: event.target.value })}
              placeholder="Comma-separated names/roles"
            />
          </BTField>
          <BTField label="Meeting notes / transcript" required>
            <BTTextArea
              value={input.notes}
              onChange={(event) => set({ notes: event.target.value })}
              maxLength={BT_LIMITS.heavyTextField}
              className="min-h-64"
              placeholder="Paste notes or transcript…"
            />
          </BTField>
          <BTField label="Context">
            <BTTextArea
              value={input.context}
              onChange={(event) => set({ context: event.target.value })}
              className="min-h-20"
              placeholder="Project, prior decisions, constraints…"
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Extract action items"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        output ? (
          <BTMeetingNotesOutputView output={output} title={input.title} />
        ) : (
          <div className="flex min-h-48 items-center justify-center p-6 text-sm text-[#8a7960]">
            Run the tool to see output here.
          </div>
        )
      }
      saveBar={
        output ? (
          <BTSaveBar
            tool={TOOL}
            title={input.title || "Meeting action items"}
            input={input as unknown as Record<string, unknown>}
            output={output as unknown as Record<string, unknown>}
            contentType="markdown"
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
          />
        ) : null
      }
    />
  );
}

export default BTMeetingNotesComponent;
