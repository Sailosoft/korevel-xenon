"use client";

// BTDoctor.Component.tsx — health concern organizer with a permanent medical
// disclaimer. Local-only; saving is optional.

import { useState } from "react";
import { AlertTriangle, Stethoscope } from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTOutputView } from "../../shared/BTOutputView";
import { BTSaveBar } from "../../shared/BTSaveBar";
import {
  BTField,
  BTRunButton,
  BTTextArea,
} from "../../shared/BTForm";
import {
  BT_DOCTOR_DISCLAIMER,
  BT_DOCTOR_TEMPLATE,
  type BTDoctorInput,
  type BTDoctorOutput,
} from "./BTDoctor.Prompt";
import { btRunDoctor } from "./BTDoctor.Server";

const TOOL = btGetTool("doctor")!;
const KNOWN_VALUES = ["concerns", "symptoms", "history"];

const EMPTY: BTDoctorInput = {
  concerns: "",
  symptoms: "",
  history: "",
  records: "",
};

export function BTDoctorComponent() {
  const [input, setInput] = useState<BTDoctorInput>(EMPTY);
  const [output, setOutput] = useState<BTDoctorOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_DOCTOR_TEMPLATE, KNOWN_VALUES);

  const set = (patch: Partial<BTDoctorInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunDoctor(input, ctx.context));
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
          <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-[#7a6547]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-600" />
            <span>{BT_DOCTOR_DISCLAIMER}</span>
          </div>
          <BTField label="Concerns" required>
            <BTTextArea
              value={input.concerns}
              onChange={(event) => set({ concerns: event.target.value })}
              maxLength={BT_LIMITS.textField}
              className="min-h-24"
              placeholder="What is worrying you?"
            />
          </BTField>
          <BTField label="Symptoms">
            <BTTextArea
              value={input.symptoms}
              onChange={(event) => set({ symptoms: event.target.value })}
              maxLength={BT_LIMITS.textField}
              className="min-h-24"
              placeholder="Symptoms, onset, duration, severity…"
            />
          </BTField>
          <BTField label="History">
            <BTTextArea
              value={input.history}
              onChange={(event) => set({ history: event.target.value })}
              className="min-h-24"
              placeholder="Relevant medical history, medications, allergies…"
            />
          </BTField>
          <BTField label="Records / notes">
            <BTTextArea
              value={input.records}
              onChange={(event) => set({ records: event.target.value })}
              className="min-h-24"
              placeholder="Paste lab results or notes you want organized."
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Organize concerns"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        <>
          {output ? (
            <>
              <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                <Stethoscope className="h-3.5 w-3.5" />
                Urgency: {output.urgency || "Not specified"}
              </div>
              <BTOutputView output={output} contentType="markdown" />
            </>
          ) : (
            <BTOutputView
              output={null}
              contentType="markdown"
              emptyMessage="Organize concerns to prepare for a clinician visit."
            />
          )}
        </>
      }
      saveBar={
        output ? (
          <BTSaveBar
            tool={TOOL}
            title="Health concern organizer"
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

export default BTDoctorComponent;
