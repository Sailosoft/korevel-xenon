"use client";

// BTSkill.Component.tsx — skill CRUD with AI-assisted drafting.
// Skills are reusable markdown instruction fragments attached to agents/tools.

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Pencil, Plus, Sparkles, Trash2, Wand2 } from "lucide-react";
import { btDB } from "../../BTDatabase";
import type { BTSkill } from "../../types/BTTypes";
import { btDraftSkill } from "../generation/BTGeneration.Server";
import { useBTAISettings } from "../settings/BTAISettings.Context";
import { btErrorMessage } from "../../btFunctions";
import {
  BTButton,
  BTField,
  BTTextArea,
  BTTextInput,
} from "../shared/BTForm";

interface SkillFormState {
  name: string;
  description: string;
  content: string;
}

const EMPTY_FORM: SkillFormState = { name: "", description: "", content: "" };

export function BTSkillComponent() {
  const skills = useLiveQuery(() => btDB.skills.orderBy("name").toArray(), []) ?? [];
  const { aiConfig } = useBTAISettings();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SkillFormState>(EMPTY_FORM);
  const [draftPrompt, setDraftPrompt] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setDraftPrompt("");
    setError(null);
  };

  const startEdit = (skill: BTSkill) => {
    setEditingId(skill.id);
    setForm({
      name: skill.name,
      description: skill.description ?? "",
      content: skill.content,
    });
    setError(null);
  };

  const handleDraft = async () => {
    if (!draftPrompt.trim()) return;
    setDrafting(true);
    setError(null);
    try {
      const draft = await btDraftSkill({
        description: draftPrompt.trim(),
        aiConfig: { provider: aiConfig.provider, model: aiConfig.model },
        temperature: aiConfig.temperature,
      });
      setForm((previous) => ({
        ...previous,
        name: draft.name || previous.name,
        content: draft.content || previous.content,
      }));
    } catch (draftError) {
      setError(btErrorMessage(draftError));
    } finally {
      setDrafting(false);
    }
  };

  const save = async () => {
    if (!form.name.trim() || !form.content.trim()) {
      setError("Name and content are required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        content: form.content.trim(),
      };
      if (editingId) {
        await btDB.skillsRepo.update(editingId, payload);
      } else {
        await btDB.skillsRepo.create(payload);
      }
      reset();
    } catch (saveError) {
      setError(btErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (skill: BTSkill) => {
    if (!window.confirm(`Delete skill "${skill.name}"?`)) return;
    try {
      await btDB.skillsRepo.delete(skill.id);
      if (editingId === skill.id) reset();
    } catch (deleteError) {
      setError(btErrorMessage(deleteError));
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[#92400e]">
            <Sparkles className="h-5 w-5" />
            <h1 className="text-xl font-bold text-[#2a2118]">Skills</h1>
          </div>
          <p className="mt-1 text-sm text-[#8a7960]">
            Reusable markdown instruction fragments appended to the system prompt
            when attached to an agent or selected in a tool context bar.
          </p>
        </div>
        <BTButton variant="secondary" onClick={reset}>
          <Plus className="h-3.5 w-3.5" /> New skill
        </BTButton>
      </header>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section className="bt-card overflow-hidden">
          <div className="bt-card-header text-sm">Skills ({skills.length})</div>
          <div className="divide-y divide-[#f1e8d8]">
            {skills.length === 0 && (
              <p className="p-4 text-sm text-[#8a7960]">
                No skills yet. Create one or draft one with AI.
              </p>
            )}
            {skills.map((skill) => (
              <div key={skill.id} className="flex items-center gap-2 px-4 py-3">
                <button
                  type="button"
                  onClick={() => startEdit(skill)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-sm font-semibold text-[#2a2118]">
                    {skill.name}
                  </p>
                  <p className="truncate text-[11px] text-[#8a7960]">
                    {skill.description || skill.content.slice(0, 80)}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(skill)}
                  className="rounded-lg p-2 text-[#7a6547] hover:bg-amber-50"
                  title="Edit"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(skill)}
                  className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="bt-card flex flex-col">
          <div className="bt-card-header flex items-center justify-between text-sm">
            <span>{editingId ? "Edit skill" : "New skill"}</span>
            {editingId && (
              <button
                type="button"
                onClick={reset}
                className="text-xs text-amber-700 underline"
              >
                cancel
              </button>
            )}
          </div>
          <div className="bt-card-body flex flex-col gap-3">
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
              <BTField label="Draft with AI" hint="Describe the technique or checklist.">
                <div className="flex gap-2">
                  <BTTextInput
                    value={draftPrompt}
                    onChange={(event) => setDraftPrompt(event.target.value)}
                    placeholder="A checklist for reviewing API error handling…"
                  />
                  <BTButton
                    variant="secondary"
                    onClick={handleDraft}
                    disabled={drafting || !draftPrompt.trim()}
                  >
                    <Wand2 className={`h-3.5 w-3.5 ${drafting ? "animate-pulse" : ""}`} />
                    {drafting ? "Drafting…" : "Draft"}
                  </BTButton>
                </div>
              </BTField>
            </div>

            <BTField label="Name" required>
              <BTTextInput
                value={form.name}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, name: event.target.value }))
                }
                placeholder="Error handling checklist"
              />
            </BTField>

            <BTField label="Description">
              <BTTextInput
                value={form.description}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    description: event.target.value,
                  }))
                }
                placeholder="Short description shown in the skill picker."
              />
            </BTField>

            <BTField label="Content (markdown)" required>
              <BTTextArea
                value={form.content}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    content: event.target.value,
                  }))
                }
                className="min-h-60 font-mono text-xs"
                placeholder={"- Check every failure path\n- Surface actionable messages"}
              />
            </BTField>

            <div className="flex justify-end gap-2 border-t border-[#f1e8d8] pt-3">
              <BTButton variant="secondary" onClick={reset}>
                Cancel
              </BTButton>
              <BTButton onClick={save} disabled={saving}>
                <Sparkles className="h-3.5 w-3.5" />
                {saving ? "Saving…" : editingId ? "Update skill" : "Create skill"}
              </BTButton>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default BTSkillComponent;
