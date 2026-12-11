"use client";

// BTDecisionJournal.tsx — explicit decision journal for the Mental Model
// workspace: add an analysis, review it later, and record the outcome.

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { CalendarClock, Plus } from "lucide-react";
import {
  BTButton,
  BTField,
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import { btErrorMessage } from "../../../btFunctions";
import {
  btCreateDecision,
  btDeleteDecision,
  btListDecisions,
  btMarkDecisionDecided,
  btSetDecisionOutcome,
} from "../../library/BTDecision.Repository";
import type {
  BTDecisionRecord,
  BTDecisionVerdict,
} from "../../../types/BTTypes";
import type {
  BTMentalModelInput,
  BTMentalModelOutput,
} from "./BTMentalModel.Prompt";

const STATUS_STYLE: Record<BTDecisionRecord["status"], string> = {
  open: "bg-amber-100 text-amber-800",
  decided: "bg-emerald-50 text-emerald-700",
  reviewed: "bg-slate-100 text-slate-600",
};

const VERDICT_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "partly", label: "Partly" },
  { value: "too-early", label: "Too early to tell" },
];

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export interface BTDecisionJournalProps {
  input: BTMentalModelInput;
  output: BTMentalModelOutput | null;
  onOpen: (record: BTDecisionRecord) => void;
}

export function BTDecisionJournal({
  input,
  output,
  onOpen,
}: BTDecisionJournalProps) {
  const decisions = useLiveQuery(() => btListDecisions(), []) ?? [];

  const [reviewAt, setReviewAt] = useState(() => addDays(30));
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [decidedId, setDecidedId] = useState<string | null>(null);
  const [chosenOption, setChosenOption] = useState("");

  const [outcomeId, setOutcomeId] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<BTDecisionVerdict>("too-early");
  const [outcomeText, setOutcomeText] = useState("");
  const [outcomeNotes, setOutcomeNotes] = useState("");

  const todayStr = today();

  const add = async () => {
    if (!output) return;
    setAdding(true);
    setError(null);
    try {
      await btCreateDecision({
        title: input.decision.trim() || "Untitled decision",
        input: input as unknown as Record<string, unknown>,
        output: output as unknown as Record<string, unknown>,
        decisionDate: today(),
        reviewAt: reviewAt || addDays(30),
        confidence: input.confidence,
      });
      setReviewAt(addDays(30));
    } catch (addError) {
      setError(btErrorMessage(addError));
    } finally {
      setAdding(false);
    }
  };

  const startDecided = (record: BTDecisionRecord) => {
    setDecidedId(record.id);
    setChosenOption(record.chosenOption ?? "");
    setOutcomeId(null);
  };

  const saveDecided = async () => {
    if (!decidedId) return;
    setBusyId(decidedId);
    setError(null);
    try {
      await btMarkDecisionDecided(decidedId, chosenOption);
      setDecidedId(null);
    } catch (decideError) {
      setError(btErrorMessage(decideError));
    } finally {
      setBusyId(null);
    }
  };

  const startOutcome = (record: BTDecisionRecord) => {
    setOutcomeId(record.id);
    setDecidedId(null);
    setVerdict(record.wasRight ?? "too-early");
    setOutcomeText(record.outcome ?? "");
    setOutcomeNotes(record.notes ?? "");
  };

  const saveOutcome = async () => {
    if (!outcomeId) return;
    setBusyId(outcomeId);
    setError(null);
    try {
      await btSetDecisionOutcome(outcomeId, {
        outcome: outcomeText.trim(),
        wasRight: verdict,
        notes: outcomeNotes.trim() || undefined,
      });
      setOutcomeId(null);
    } catch (outcomeError) {
      setError(btErrorMessage(outcomeError));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (record: BTDecisionRecord) => {
    if (!window.confirm(`Delete "${record.title}"?`)) return;
    setBusyId(record.id);
    setError(null);
    try {
      await btDeleteDecision(record.id);
      if (outcomeId === record.id) setOutcomeId(null);
      if (decidedId === record.id) setDecidedId(null);
    } catch (deleteError) {
      setError(btErrorMessage(deleteError));
    } finally {
      setBusyId(null);
    }
  };

  const isDue = (record: BTDecisionRecord) =>
    record.status !== "reviewed" &&
    Boolean(record.reviewAt) &&
    record.reviewAt.slice(0, 10) <= todayStr;

  return (
    <section className="bt-card">
      <div className="bt-card-header flex items-center justify-between text-sm">
        <span className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-amber-600" />
          Decision journal
          {decisions.length > 0 && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
              {decisions.length}
            </span>
          )}
        </span>
      </div>
      <div className="bt-card-body flex flex-col gap-3">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-end gap-2">
          <BTField label="Review date" className="w-40">
            <BTTextInput
              type="date"
              value={reviewAt}
              onChange={(event) => setReviewAt(event.target.value)}
            />
          </BTField>
          <BTButton onClick={add} disabled={!output || adding}>
            <Plus className="h-3.5 w-3.5" />
            {adding ? "Adding…" : "Add current analysis"}
          </BTButton>
          {!output && (
            <span className="text-[11px] text-[#8a7960]">
              Run an analysis first.
            </span>
          )}
        </div>

        {decisions.length === 0 ? (
          <p className="text-sm text-[#8a7960]">
            No decisions yet. Add an analysis to start a review loop and record
            how it turned out.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {decisions.map((record) => (
              <div
                key={record.id}
                className="rounded-xl border border-[#ece2d0] bg-white p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#2a2118]">
                      {record.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8a7960]">
                      Decided {record.decisionDate} · Review {record.reviewAt}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${STATUS_STYLE[record.status]}`}
                    >
                      {record.status}
                    </span>
                    {isDue(record) && (
                      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                        Review due
                      </span>
                    )}
                  </div>
                </div>

                {record.chosenOption && (
                  <p className="mt-1 text-xs text-[#5a4630]">
                    <span className="font-semibold">Chosen: </span>
                    {record.chosenOption}
                  </p>
                )}
                {record.wasRight && (
                  <p className="mt-0.5 text-xs text-[#5a4630]">
                    <span className="font-semibold">Outcome: </span>
                    {record.wasRight}
                    {record.outcome ? ` — ${record.outcome}` : ""}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpen(record)}
                    className="rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#5a4630] transition-colors hover:bg-amber-50"
                  >
                    Open
                  </button>
                  {record.status !== "reviewed" && (
                    <button
                      type="button"
                      onClick={() => startDecided(record)}
                      disabled={busyId === record.id}
                      className="rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#5a4630] transition-colors hover:bg-amber-50 disabled:opacity-50"
                    >
                      Mark decided
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startOutcome(record)}
                    className="rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#5a4630] transition-colors hover:bg-amber-50"
                  >
                    Record outcome
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(record)}
                    disabled={busyId === record.id}
                    className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>

                {decidedId === record.id && (
                  <div className="mt-2 flex flex-col gap-2 rounded-lg bg-[#fbf7ef] p-3">
                    <BTField label="Which option did you choose?">
                      <BTTextInput
                        value={chosenOption}
                        onChange={(event) => setChosenOption(event.target.value)}
                        placeholder="Option you committed to"
                      />
                    </BTField>
                    <div className="flex items-center gap-2">
                      <BTButton
                        onClick={() => void saveDecided()}
                        disabled={busyId === record.id || !chosenOption.trim()}
                      >
                        {busyId === record.id ? "Saving…" : "Save decision"}
                      </BTButton>
                      <BTButton
                        variant="ghost"
                        onClick={() => setDecidedId(null)}
                      >
                        Cancel
                      </BTButton>
                    </div>
                  </div>
                )}

                {outcomeId === record.id && (
                  <div className="mt-2 flex flex-col gap-2 rounded-lg bg-[#fbf7ef] p-3">
                    <BTField label="Did the decision work out?">
                      <BTSelect
                        value={verdict}
                        onChange={(event) =>
                          setVerdict(event.target.value as BTDecisionVerdict)
                        }
                        options={VERDICT_OPTIONS}
                      />
                    </BTField>
                    <BTField label="Outcome">
                      <BTTextArea
                        value={outcomeText}
                        onChange={(event) => setOutcomeText(event.target.value)}
                        className="min-h-16"
                        placeholder="What actually happened?"
                      />
                    </BTField>
                    <BTField label="Notes">
                      <BTTextInput
                        value={outcomeNotes}
                        onChange={(event) => setOutcomeNotes(event.target.value)}
                        placeholder="Optional lessons for next time"
                      />
                    </BTField>
                    <div className="flex items-center gap-2">
                      <BTButton
                        onClick={() => void saveOutcome()}
                        disabled={busyId === record.id}
                      >
                        {busyId === record.id ? "Saving…" : "Save outcome"}
                      </BTButton>
                      <BTButton
                        variant="ghost"
                        onClick={() => setOutcomeId(null)}
                      >
                        Cancel
                      </BTButton>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default BTDecisionJournal;
