"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { BTPatient } from "../../../types/BTTypes";
import { btErrorMessage } from "../../../btFunctions";
import {
  BTButton,
  BTField,
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_HEALTH_COLORS,
  BT_HEALTH_SEX_OPTIONS,
  type BTHealthColor,
} from "./BTDoctor.Functions";
import { btCreatePatient, btUpdatePatient } from "./BTDoctor.Repository";

export interface BTDoctorPatientFormProps {
  open: boolean;
  patient?: BTPatient | null;
  onClose: () => void;
  onSaved?: (patient: BTPatient) => void;
}

interface FormState {
  displayName: string;
  dateOfBirth: string;
  sexAtBirth: string;
  bloodType: string;
  allergiesSummary: string;
  notes: string;
  color: BTHealthColor;
}

const EMPTY: FormState = {
  displayName: "",
  dateOfBirth: "",
  sexAtBirth: "unknown",
  bloodType: "",
  allergiesSummary: "",
  notes: "",
  color: "amber",
};

export function BTDoctorPatientForm({
  open,
  patient,
  onClose,
  onSaved,
}: BTDoctorPatientFormProps) {
  const [form, setForm] = useState<FormState>(() =>
    patient
      ? {
          displayName: patient.displayName,
          dateOfBirth: patient.dateOfBirth ?? "",
          sexAtBirth: patient.sexAtBirth ?? "unknown",
          bloodType: patient.bloodType ?? "",
          allergiesSummary: patient.allergiesSummary ?? "",
          notes: patient.notes ?? "",
          color: (patient.color as BTHealthColor) ?? "amber",
        }
      : EMPTY,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const set = (patch: Partial<FormState>) =>
    setForm((previous) => ({ ...previous, ...patch }));

  const submit = async () => {
    if (!form.displayName.trim()) {
      setError("A patient name is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        displayName: form.displayName.trim(),
        dateOfBirth: form.dateOfBirth || undefined,
        sexAtBirth: form.sexAtBirth as BTPatient["sexAtBirth"],
        bloodType: form.bloodType.trim() || undefined,
        allergiesSummary: form.allergiesSummary.trim() || undefined,
        notes: form.notes.trim() || undefined,
        color: form.color,
      };
      const saved = patient
        ? await btUpdatePatient(patient.id, payload)
        : await btCreatePatient(payload);
      if (saved) onSaved?.(saved);
      onClose();
    } catch (saveError) {
      setError(btErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#ece2d0] bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={patient ? "Edit patient" : "New patient"}
      >
        <div className="flex items-center justify-between border-b border-[#ece2d0] px-4 py-3">
          <h3 className="text-sm font-semibold text-[#2a2118]">
            {patient ? "Edit patient" : "New patient"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7a6547] hover:bg-[#f1e8d8]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="bt-scroll flex flex-1 flex-col gap-3 overflow-auto px-4 py-4">
          <BTField label="Display name" required>
            <BTTextInput
              value={form.displayName}
              onChange={(event) => set({ displayName: event.target.value })}
              placeholder="Name or nickname"
              autoFocus
            />
          </BTField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Date of birth">
              <BTTextInput
                type="date"
                value={form.dateOfBirth}
                onChange={(event) => set({ dateOfBirth: event.target.value })}
              />
            </BTField>
            <BTField label="Sex at birth">
              <BTSelect
                value={form.sexAtBirth}
                onChange={(event) => set({ sexAtBirth: event.target.value })}
                options={[...BT_HEALTH_SEX_OPTIONS]}
              />
            </BTField>
            <BTField label="Blood type">
              <BTTextInput
                value={form.bloodType}
                onChange={(event) => set({ bloodType: event.target.value })}
                placeholder="e.g. O+"
              />
            </BTField>
            <BTField label="Chart color">
              <BTSelect
                value={form.color}
                onChange={(event) =>
                  set({ color: event.target.value as BTHealthColor })
                }
                options={BT_HEALTH_COLORS.map((color) => ({
                  value: color,
                  label: color.charAt(0).toUpperCase() + color.slice(1),
                }))}
              />
            </BTField>
          </div>
          <BTField
            label="Allergy summary"
            hint="Shown as a banner on the chart; full entries live under Records."
          >
            <BTTextInput
              value={form.allergiesSummary}
              onChange={(event) => set({ allergiesSummary: event.target.value })}
              placeholder="e.g. Penicillin, peanuts"
            />
          </BTField>
          <BTField label="Notes">
            <BTTextArea
              value={form.notes}
              onChange={(event) => set({ notes: event.target.value })}
              className="min-h-20"
              placeholder="Background, preferences, emergency contact…"
            />
          </BTField>

          {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-[#ece2d0] px-4 py-3">
          <BTButton variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </BTButton>
          <BTButton onClick={submit} disabled={saving}>
            {saving ? "Saving…" : patient ? "Save changes" : "Create patient"}
          </BTButton>
        </div>
      </div>
    </div>
  );
}

export default BTDoctorPatientForm;
