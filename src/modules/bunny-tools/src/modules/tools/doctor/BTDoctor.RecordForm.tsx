"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { BTHealthRecord } from "../../../types/BTTypes";
import { btErrorMessage } from "../../../btFunctions";
import {
  BTButton,
  BTField,
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_HEALTH_RECORD_KIND_OPTIONS,
  BT_HEALTH_RECORD_STATUS_OPTIONS,
  btHealthRecordKindLabel,
  btTodayIso,
} from "./BTDoctor.Functions";
import {
  btCreateHealthRecord,
  btUpdateHealthRecord,
} from "./BTDoctor.Repository";

export interface BTDoctorRecordFormProps {
  open: boolean;
  patientId: string;
  record?: BTHealthRecord | null;
  onClose: () => void;
  onSaved?: (record: BTHealthRecord) => void;
}

interface FormState {
  kind: string;
  title: string;
  details: string;
  status: string;
  recordedAt: string;
  source: string;
}

const EMPTY: FormState = {
  kind: "condition",
  title: "",
  details: "",
  status: "active",
  recordedAt: "",
  source: "",
};

export function BTDoctorRecordForm({
  open,
  patientId,
  record,
  onClose,
  onSaved,
}: BTDoctorRecordFormProps) {
  const [form, setForm] = useState<FormState>(() =>
    record
      ? {
          kind: record.kind,
          title: record.title,
          details: record.details ?? "",
          status: record.status ?? "unknown",
          recordedAt: record.recordedAt,
          source: record.source ?? "",
        }
      : { ...EMPTY, recordedAt: btTodayIso() },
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
    if (!form.title.trim()) {
      setError("A title is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        kind: form.kind as BTHealthRecord["kind"],
        title: form.title.trim(),
        details: form.details.trim() || undefined,
        status: form.status as BTHealthRecord["status"],
        recordedAt: form.recordedAt || btTodayIso(),
        source: form.source.trim() || undefined,
      };
      const saved = record
        ? await btUpdateHealthRecord(record.id, payload)
        : await btCreateHealthRecord(patientId, payload);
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
        aria-label={record ? "Edit record" : "Add record"}
      >
        <div className="flex items-center justify-between border-b border-[#ece2d0] px-4 py-3">
          <h3 className="text-sm font-semibold text-[#2a2118]">
            {record ? "Edit record" : "Add chart record"}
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Type" required>
              <BTSelect
                value={form.kind}
                onChange={(event) => set({ kind: event.target.value })}
                options={BT_HEALTH_RECORD_KIND_OPTIONS}
              />
            </BTField>
            <BTField label="Status">
              <BTSelect
                value={form.status}
                onChange={(event) => set({ status: event.target.value })}
                options={BT_HEALTH_RECORD_STATUS_OPTIONS}
              />
            </BTField>
          </div>
          <BTField label="Title" required>
            <BTTextInput
              value={form.title}
              onChange={(event) => set({ title: event.target.value })}
              placeholder={`e.g. ${btHealthRecordKindLabel(form.kind as BTHealthRecord["kind"])} name`}
              autoFocus
            />
          </BTField>
          <BTField label="Date">
            <BTTextInput
              type="date"
              value={form.recordedAt}
              onChange={(event) => set({ recordedAt: event.target.value })}
            />
          </BTField>
          <BTField label="Details">
            <BTTextArea
              value={form.details}
              onChange={(event) => set({ details: event.target.value })}
              className="min-h-28"
              placeholder="Dosage, result, notes, or context…"
            />
          </BTField>
          <BTField label="Source">
            <BTTextInput
              value={form.source}
              onChange={(event) => set({ source: event.target.value })}
              placeholder="e.g. Lab report, clinic visit"
            />
          </BTField>

          {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-[#ece2d0] px-4 py-3">
          <BTButton variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </BTButton>
          <BTButton onClick={submit} disabled={saving}>
            {saving ? "Saving…" : record ? "Save changes" : "Add record"}
          </BTButton>
        </div>
      </div>
    </div>
  );
}

export default BTDoctorRecordForm;
