"use client";

import { useEffect, useState } from "react";
import { ShieldAlert, X } from "lucide-react";

export interface BTDoctorConsentModalProps {
  open: boolean;
  onAccept: () => void;
  onCancel: () => void;
}

export function BTDoctorConsentModal({
  open,
  onAccept,
  onCancel,
}: BTDoctorConsentModalProps) {
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onCancel}
    >
      <div
        className="flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#ece2d0] bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="AI consultation consent"
      >
        <div className="flex items-center justify-between border-b border-[#ece2d0] px-4 py-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            <h3 className="text-sm font-semibold text-[#2a2118]">
              Before generating a consultation
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 text-[#7a6547] hover:bg-[#f1e8d8]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3 px-4 py-4 text-sm text-[#5a4630]">
          <p>
            Patient charts and records stay in this browser. When you generate a
            consultation, the text shown on the form plus the selected chart
            context is sent to the AI provider configured in AI Settings.
          </p>
          <p>
            De-identification is on by default: patient name and exact date of
            birth are removed, and only selected records are included. Free-text
            notes may still contain identifying details, so review them before
            generating.
          </p>
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-[#7a6547]">
            This tool organizes information; it is not medical advice,
            diagnosis, or treatment.
          </p>
          <label className="flex items-start gap-2 text-xs text-[#5a4630]">
            <input
              type="checkbox"
              checked={checked}
              onChange={(event) => setChecked(event.target.checked)}
              className="mt-0.5 accent-amber-500"
            />
            <span>
              I understand that selected health information is sent to my AI
              provider for this consultation.
            </span>
          </label>
        </div>

        <div className="flex justify-end gap-2 border-t border-[#ece2d0] px-4 py-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#ece2d0] px-3 py-1.5 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onAccept}
            disabled={!checked}
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-[#2a2118] hover:bg-amber-400 disabled:opacity-50"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}

export default BTDoctorConsentModal;
