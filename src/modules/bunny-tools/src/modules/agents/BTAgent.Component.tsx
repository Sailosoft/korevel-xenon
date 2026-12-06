"use client";

// BTAgent.Component.tsx — agent CRUD with AI-assisted drafting.
//
// Agents are reusable personas: system instructions plus an optional
// provider/model override and attached skills.

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Pencil, Plus, Sparkles, Trash2, Users, Wand2 } from "lucide-react";
import { HELIX_PROVIDER_LABELS, type HelixAIProvider } from "@/src/modules/helix";
import { btDB } from "../../BTDatabase";
import type { BTAgent } from "../../types/BTTypes";
import { btDraftAgent } from "../generation/BTGeneration.Server";
import { useBTAISettings } from "../settings/BTAIS


d zavd7

\settings.Context";
import { btErrorMessage } from "../../btFunctions";
import {
  BTButton,
  BTField,
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../shared/BTForm";

interface AgentFormState {
  name: string;
  description: string;
  instructions: string;
  provider: string;
  model: string;
  skillIds: string[];
}

const EMPTY_FORM: AgentFormState = {
  name: "",
  description: "",
  instructions: "",
  provider: "",
  model: "",
  skillIds: [],
};

export function BTAgentComponent() {
  const agents = useLiveQuery(() => btDB.agents.orderBy("name").toArray(), []) ?? [];
  const skills = useLiveQuery(() => btDB.skills.orderBy("name").toArray(), []) ?? [];
  const { aiConfig } = useBTAISettings();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AgentFormState>(EMPTY_FORM);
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

  const startEdit = (agent: BTAgent) => {
    setEditingId(agent.id);
    setForm({
      name: agent.name,
      description: agent.description ?? "",
      instructions: agent.instructions,
      provider: agent.provider ?? "",
      model: agent.model ?? "",
      skillIds: agent.skillIds ?? [],
    });
    setError(null);
  };

  const handleDraft = async () => {
    if (!draftPrompt.trim()) return;
    setDrafting(true);
    setError(null);
    try {
      const draft = await btDraftAgent({
        description: draftPrompt.trim(),
        aiConfig: { provider: aiConfig.provider, model: aiConfig.model },
        temperature: aiConfig.temperature,
      });
      setForm((previous) => ({
        ...previous,
        name: draft.name || previous.name,
        instructions: draft.instructions || previous.instructions,
      }));
    } catch (draftError) {
      setError(btErrorMessage(draftError));
    } finally {
      setDrafting(false);
    }
  };

  const save = async () => {
    if (!form.name.trim() || !form.instructions.trim()) {
      setError("Name and instructions are required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        instructions: form.instructions.trim(),
        provider: (form.provider || undefined) as HelixAIProvider | undefined,
        model: form.model.trim() || undefined,
        skillIds: form.skillIds,
      };
      if (editingId) {
        await btDB.agentsRepo.update(editingId, payload);
      } else {
        await btDB.agentsRepo.create(payload);
      }
      reset();
    } catch (saveError) {
      setError(btErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (agent: BTAgent) => {
    if (!window.confirm(`Delete agent "${agent.name}"?`)) return;
    try {
      await btDB.agentsRepo.delete(agent.id);
      if (editingId === agent.id) reset();
    } catch (deleteError) {
      setError(btErrorMessage(deleteError));
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[#92400e]">
            <Users className="h-5 w-5" />
            <h1 className="text-xl font-bold text-[#2a2118]">Agents</h1>
          </div>
          <p className="mt-1 text-sm text-[#8a7960]">
            Reusable personas with optional provider/model overrides and attached
            skills. Select an agent in any tool context bar.
          </p>
        </div>
        <BTButton variant="secondary" onClick={reset}>
          <Plus className="h-3.5 w-3.5" /> New agent
        </BTButton>
      </header>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section className="bt-card overflow-hidden">
          <div className="bt-card-header text-sm">Agents ({agents.length})</div>
          <div className="divide-y divide-[#f1e8d8]">
            {agents.length === 0 && (
              <p className="p-4 text-sm text-[#8a7960]">
                No agents yet. Create one or draft one with AI.
              </p>
            )}
            {agents.map((agent) => (
              <div key={agent.id} className="flex items-center gap-2 px-4 py-3">
                <button
                  type="button"
                  onClick={() => startEdit(agent)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-sm font-semibold text-[#2a2118]">
                    {agent.name}
                  </p>
                  <p className="truncate text-[11px] text-[#8a7960]">
                    {agent.provider ?? "global provider"} ·{" "}
                    {agent.skillIds?.length ?? 0} skill(s)
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(agent)}
                  className="rounded-lg p-2 text-[#7a6547] hover:bg-amber-50"
                  title="Edit"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(agent)}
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
            <span>{editingId ? "Edit agent" : "New agent"}</span>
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
              <BTField label="Draft with AI" hint="Describe the persona you need.">
                <div className="flex gap-2">
                  <BTTextInput
                    value={draftPrompt}
                    onChange={(event) => setDraftPrompt(event.target.value)}
                    placeholder="A senior technical editor who…"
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
                placeholder="Technical Editor"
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
                placeholder="Short description shown in the agent picker."
              />
            </BTField>

            <div className="grid grid-cols-2 gap-3">
              <BTField label="Provider override" hint="Optional">
                <BTSelect
                  value={form.provider}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      provider: event.target.value,
                    }))
                  }
                  options={[
                    { value: "", label: "Inherit global" },
                    ...(
                      Object.entries(HELIX_PROVIDER_LABELS) as Array<
                        [HelixAIProvider, string]
                      >
                    ).map(([value, label]) => ({ value, label })),
                  ]}
                />
              </BTField>
              <BTField label="Model override" hint="Optional">
                <BTTextInput
                  value={form.model}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      model: event.target.value,
                    }))
                  }
                  placeholder="Inherit global"
                />
              </BTField>
            </div>

            <BTField label="Instructions" required>
              <BTTextArea
                value={form.instructions}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    instructions: event.target.value,
                  }))
                }
                className="min-h-40"
                placeholder="You are a…"
              />
            </BTField>

            <BTField label="Attached skills">
              <div className="flex flex-wrap gap-2">
                {skills.length === 0 && (
                  <span className="text-xs text-[#8a7960]">No skills available.</span>
                )}
                {skills.map((skill) => {
                  const checked = form.skillIds.includes(skill.id);
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() =>
                        setForm((previous) => ({
                          ...previous,
                          skillIds: checked
                            ? previous.skillIds.filter((id) => id !== skill.id)
                            : [...previous.skillIds, skill.id],
                        }))
                      }
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        checked
                          ? "bg-amber-500 text-[#2a2118]"
                          : "bg-amber-500/10 text-[#7a6547] hover:bg-amber-500/20"
                      }`}
                    >
                      {skill.name}
                    </button>
                  );
                })}
              </div>
            </BTField>

            <div className="flex justify-end gap-2 border-t border-[#f1e8d8] pt-3">
              <BTButton variant="secondary" onClick={reset}>
                Cancel
              </BTButton>
              <BTButton onClick={save} disabled={saving}>
                <Sparkles className="h-3.5 w-3.5" />
                {saving ? "Saving…" : editingId ? "Update agent" : "Create agent"}
              </BTButton>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default BTAgentComponent;
