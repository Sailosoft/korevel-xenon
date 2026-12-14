"use client";

import { useState } from "react";
import { Bot, Loader2 } from "lucide-react";
import { btErrorMessage } from "../../../btFunctions";
import type { BTDoctorQuestionAnswer } from "./BTDoctor.Prompt";

export interface BTDoctorQuestionAnswerProps {
  question: string;
  onAsk: (question: string) => Promise<BTDoctorQuestionAnswer>;
}

export function BTDoctorQuestionAnswerView({
  question,
  onAsk,
}: BTDoctorQuestionAnswerProps) {
  const [answer, setAnswer] = useState<BTDoctorQuestionAnswer | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    setRunning(true);
    setError(null);
    try {
      setAnswer(await onAsk(question));
    } catch (askError) {
      setError(btErrorMessage(askError));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="mt-1">
      {!answer && (
        <button
          type="button"
          onClick={() => void ask()}
          disabled={running}
          className="flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-60"
        >
          {running ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Bot className="h-3 w-3" />
          )}
          {running ? "Answering…" : "AI answer"}
        </button>
      )}
      {error && <p className="mt-1 text-[11px] text-rose-600">{error}</p>}
      {answer && (
        <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/60 p-2.5 text-xs text-[#5a4630]">
          <p className="whitespace-pre-wrap">{answer.answer}</p>
          {answer.caveats.length > 0 && (
            <ul className="mt-1.5 list-disc pl-4 text-[11px] text-[#8a7960]">
              {answer.caveats.map((caveat, index) => (
                <li key={`${caveat}-${index}`}>{caveat}</li>
              ))}
            </ul>
          )}
          <p className="mt-1.5 text-[10px] text-[#8a7960]">{answer.disclaimer}</p>
        </div>
      )}
    </div>
  );
}

export default BTDoctorQuestionAnswerView;
