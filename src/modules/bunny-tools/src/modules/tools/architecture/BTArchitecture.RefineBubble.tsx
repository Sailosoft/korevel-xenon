"use client";

import { useState } from "react";
import { Loader2, MessageSquare, Send, X } from "lucide-react";
import { BTButton, BTTextInput } from "../../shared/BTForm";
import { btErrorMessage } from "../../../btFunctions";

export interface BTArchitectureRefineMessage {
  role: "user" | "assistant";
  content: string;
}

export interface BTArchitectureRefineBubbleProps {
  disabled?: boolean;
  running: boolean;
  error?: string | null;
  messages: BTArchitectureRefineMessage[];
  onRefine: (instruction: string) => Promise<void>;
}

export function BTArchitectureRefineBubble({
  disabled,
  running,
  error,
  messages,
  onRefine,
}: BTArchitectureRefineBubbleProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const send = async () => {
    const instruction = input.trim();
    if (!instruction || running || disabled) return;
    setInput("");
    setLocalError(null);
    try {
      await onRefine(instruction);
    } catch (refineError) {
      setLocalError(btErrorMessage(refineError));
    }
  };

  return (
    <>
      {open && (
        <section className="fixed bottom-20 right-4 z-40 flex max-h-[70vh] w-[340px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#ece2d0] bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-[#ece2d0] bg-[#fbf7ef] px-3 py-2">
            <span className="flex items-center gap-2 text-xs font-semibold text-[#2a2118]">
              <MessageSquare className="h-3.5 w-3.5 text-amber-600" />
              Refine architecture
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded p-1 text-[#8a7960] hover:bg-amber-50"
              aria-label="Close refinement chat"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="bt-scroll flex max-h-72 flex-col gap-2 overflow-auto p-3">
            {messages.length === 0 && (
              <p className="text-xs text-[#8a7960]">
                Generate an architecture, then ask it to refine the current
                output. Each refinement creates a new retained version.
              </p>
            )}
            {messages.map((message, index) => (
              <div
                key={index}
                className={`rounded-xl px-2.5 py-2 text-xs whitespace-pre-wrap ${
                  message.role === "user"
                    ? "ml-auto max-w-[88%] bg-amber-500/15 text-[#4a3720]"
                    : "mr-auto max-w-[92%] bg-[#fbf7ef] text-[#3a2f22]"
                }`}
              >
                {message.content}
              </div>
            ))}
            {running && (
              <div className="flex items-center gap-1.5 text-[11px] text-[#8a7960]">
                <Loader2 className="h-3 w-3 animate-spin text-amber-500" />
                Refining output…
              </div>
            )}
          </div>
          {(error || localError) && (
            <p className="border-t border-rose-100 bg-rose-50 px-3 py-1.5 text-[11px] text-rose-700">
              {localError || error}
            </p>
          )}
          <div className="flex gap-1.5 border-t border-[#ece2d0] p-2">
            <BTTextInput
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send();
                }
              }}
              disabled={disabled || running}
              placeholder={disabled ? "Generate an architecture first" : "e.g. add caching layer…"}
              className="py-1.5 text-xs"
            />
            <BTButton
              onClick={() => void send()}
              disabled={disabled || running || !input.trim()}
              className="px-2.5 py-1.5"
            >
              {running ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </BTButton>
          </div>
        </section>
      )}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500 text-[#2a2118] shadow-lg shadow-amber-900/20 transition-colors hover:bg-amber-400"
        aria-label="Toggle architecture refinement"
        title="Refine architecture"
      >
        <MessageSquare className="h-5 w-5" />
      </button>
    </>
  );
}

export default BTArchitectureRefineBubble;
