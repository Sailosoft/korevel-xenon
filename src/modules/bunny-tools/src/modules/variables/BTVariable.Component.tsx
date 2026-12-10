"use client";

// BTVariable.Component.tsx — variable CRUD + AI-assisted suggestions.
//
// Variables are shared `{{name}}` values. Secret values are stored locally as
// plain strings (as the plan requires) but masked in the UI.

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Eye, EyeOff, Plus, Trash2, Variable, Wand2, X } from "lucide-react";
import { btDB } from "../../BTDatabase";
import type { BTVariable, BTVariableType } from "../../types/BTTypes";
import { btSuggestVariables } from "../generation/BTGeneration.Server";
import { useBTAISettings } from "../settings/BTAISettings.Context";
import {
  btErrorMessage,
  btIsValidVariableName,
  btNormalizeVariableName,
} from "../../btFunctions";
import {
  BTButton,
  BTField,
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../shared/BTForm";
import {
  BTVariableCodeEditor,
  type BTCodeLanguage,
} from "../shared/BTVariableCodeEditor";

interface VariableFormState {
  name: string;
  description: string;
  value: string;
  secret: boolean;
  type: BTVariableType;
}

const EMPTY_FORM: VariableFormState = {
  name: "",
  description: "",
  value: "",
  secret: false,
  type: "text",
};

export function BTVariableComponent() {
  const variables =
    useLiveQuery(() => btDB.variables.orderBy("name").toArray(), []) ?? [];
  const { aiConfig } = useBTAISettings();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<VariableFormState>(EMPTY_FORM);
  const [suggestPrompt, setSuggestPrompt] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [suggestions, setSuggestions] = useState<
    Array<{ name: string; description: string; sampleValue: string }>
  >([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [codeLanguage, setCodeLanguage] = useState<BTCodeLanguage>("json");

  const reset = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
  };

  const startEdit = (variable: BTVariable) => {
    setEditingId(variable.id);
    setForm({
      name: variable.name,
      description: variable.description ?? "",
      value: variable.value,
      secret: Boolean(variable.secret),
      type: variable.type ?? "text",
    });
    setError(null);
  };

  const handleSuggest = async () => {
    if (!suggestPrompt.trim()) return;
    setSuggesting(true);
    setError(null);
    try {
      const result = await btSuggestVariables({
        description: suggestPrompt.trim(),
        aiConfig: { provider: aiConfig.provider, model: aiConfig.model },
        temperature: aiConfig.temperature,
      });
      setSuggestions(
        result.variables
          .map((suggestion) => ({
            ...suggestion,
            name: btNormalizeVariableName(suggestion.name),
          }))
          .filter((suggestion) => suggestion.name.length > 0),
      );
    } catch (suggestError) {
      setError(btErrorMessage(suggestError));
    } finally {
      setSuggesting(false);
    }
  };

  const save = async () => {
    const name = btNormalizeVariableName(form.name);
    if (!name) {
      setError("Variable names must match ^[a-z][a-z0-9_]*$.");
      return;
    }
    if (!btIsValidVariableName(name)) {
      setError("Variable names must match ^[a-z][a-z0-9_]*$.");
      return;
    }
    if (variables.some((variable) => variable.name === name && variable.id !== editingId)) {
      setError(`A variable named "${name}" already exists.`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name,
        description: form.description.trim() || undefined,
        value: form.value,
        secret: form.secret || undefined,
        type: form.type,
      };
      if (editingId) {
        await btDB.variablesRepo.update(editingId, payload);
      } else {
        await btDB.variablesRepo.create(payload);
      }
      reset();
    } catch (saveError) {
      setError(btErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (variable: BTVariable) => {
    if (!window.confirm(`Delete variable "${variable.name}"?`)) return;
    try {
      await btDB.variablesRepo.delete(variable.id);
      if (editingId === variable.id) reset();
    } catch (deleteError) {
      setError(btErrorMessage(deleteError));
    }
  };

  const createFromSuggestion = async (suggestion: {
    name: string;
    description: string;
    sampleValue: string;
  }) => {
    if (variables.some((variable) => variable.name === suggestion.name)) {
      setError(`A variable named "${suggestion.name}" already exists.`);
      return;
    }
    try {
      await btDB.variablesRepo.create({
        name: suggestion.name,
        description: suggestion.description || undefined,
        value: suggestion.sampleValue,
      });
      setSuggestions((previous) =>
        previous.filter((item) => item.name !== suggestion.name),
      );
    } catch (createError) {
      setError(btErrorMessage(createError));
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1300px] flex-col gap-5">
      <header>
        <div className="flex items-center gap-2 text-[#92400e]">
          <Variable className="h-5 w-5" />
          <h1 className="text-xl font-bold text-[#2a2118]">Variables</h1>
        </div>
        <p className="mt-1 text-sm text-[#8a7960]">
          Shared values referenced as <code className="font-mono">{"{{name}}"}</code>{" "}
          in prompt templates. Secret values stay local but are masked in the UI.
        </p>
      </header>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section className="bt-card overflow-hidden">
          <div className="bt-card-header text-sm">
            Variables ({variables.length})
          </div>
          <div className="divide-y divide-[#f1e8d8]">
            {variables.length === 0 && (
              <p className="p-4 text-sm text-[#8a7960]">
                No variables yet. Create one or ask AI for suggestions.
              </p>
            )}
            {variables.map((variable) => (
              <div key={variable.id} className="flex items-center gap-2 px-4 py-3">
                <button
                  type="button"
                  onClick={() => startEdit(variable)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="flex items-center gap-2 truncate text-sm font-semibold text-[#2a2118]">
                    <span className="font-mono">{variable.name}</span>
                    {variable.secret && (
                      <span className="rounded bg-amber-100 px-1 text-[9px] uppercase text-amber-800">
                        secret
                      </span>
                    )}
                  </p>
                  <p className="truncate text-[11px] text-[#8a7960]">
                    {variable.description || "No description"}
                  </p>
                </button>
                {variable.secret ? (
                  <button
                    type="button"
                    onClick={() =>
                      setRevealed((previous) => ({
                        ...previous,
                        [variable.id]: !previous[variable.id],
                      }))
                    }
                    className="rounded-lg p-2 text-[#7a6547] hover:bg-amber-50"
                    title="Reveal value"
                  >
                    {revealed[variable.id] ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => remove(variable)}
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
            <span>{editingId ? "Edit variable" : "New variable"}</span>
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
              <BTField
                label="Suggest with AI"
                hint="Describe the workflow and proposed variables."
              >
                <div className="flex gap-2">
                  <BTTextInput
                    value={suggestPrompt}
                    onChange={(event) => setSuggestPrompt(event.target.value)}
                    placeholder="A newsletter workflow with author and tone…"
                  />
                  <BTButton
                    variant="secondary"
                    onClick={handleSuggest}
                    disabled={suggesting || !suggestPrompt.trim()}
                  >
                    <Wand2 className={`h-3.5 w-3.5 ${suggesting ? "animate-pulse" : ""}`} />
                    {suggesting ? "Thinking…" : "Suggest"}
                  </BTButton>
                </div>
              </BTField>
              {suggestions.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  {suggestions.map((suggestion) => (
                    <div
                      key={suggestion.name}
                      className="flex items-center gap-2 rounded-lg bg-white px-2 py-1.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[11px] font-semibold text-[#5a4630]">
                          {suggestion.name}
                        </p>
                        <p className="truncate text-[10px] text-[#8a7960]">
                          {suggestion.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => createFromSuggestion(suggestion)}
                        className="rounded-md bg-amber-500 p-1 text-[#2a2118] hover:bg-amber-400"
                        title="Add variable"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSuggestions((previous) =>
                            previous.filter((item) => item.name !== suggestion.name),
                          )
                        }
                        className="rounded-md p-1 text-[#8a7960] hover:bg-[#f1e8d8]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <BTField
              label="Name"
              required
              hint="Lowercase letters, numbers, and underscores; starts with a letter."
            >
              <BTTextInput
                value={form.name}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, name: event.target.value }))
                }
                placeholder="brand_voice"
                className="font-mono"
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
                placeholder="How this value is used"
              />
            </BTField>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <BTField label="Type" hint="Editor used for this value.">
                <BTSelect
                  value={form.type}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      type: event.target.value as BTVariableType,
                    }))
                  }
                  options={[
                    { value: "text", label: "Text" },
                    { value: "textarea", label: "Long text" },
                    { value: "code", label: "Code" },
                  ]}
                />
              </BTField>
              {form.type === "code" && (
                <BTField label="Code language">
                  <BTSelect
                    value={codeLanguage}
                    onChange={(event) =>
                      setCodeLanguage(event.target.value as BTCodeLanguage)
                    }
                    options={[
                      { value: "json", label: "JSON" },
                      { value: "yaml", label: "YAML" },
                      { value: "javascript", label: "JavaScript" },
                      { value: "text", label: "Plain text" },
                    ]}
                  />
                </BTField>
              )}
            </div>

            <BTField label="Value" required>
              {form.type === "text" && (
                <BTTextInput
                  value={form.value}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      value: event.target.value,
                    }))
                  }
                />
              )}
              {form.type === "textarea" && (
                <BTTextArea
                  value={form.value}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      value: event.target.value,
                    }))
                  }
                  className="min-h-24"
                />
              )}
              {form.type === "code" && (
                <BTVariableCodeEditor
                  value={form.value}
                  onChange={(next) =>
                    setForm((previous) => ({ ...previous, value: next }))
                  }
                  language={codeLanguage}
                  height={200}
                />
              )}
            </BTField>

            <label className="flex items-center gap-2 text-xs text-[#5a4630]">
              <input
                type="checkbox"
                checked={form.secret}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    secret: event.target.checked,
                  }))
                }
                className="accent-amber-500"
              />
              Secret — mask this value in the UI
            </label>

            <div className="flex justify-end gap-2 border-t border-[#f1e8d8] pt-3">
              <BTButton variant="secondary" onClick={reset}>
                Cancel
              </BTButton>
              <BTButton onClick={save} disabled={saving}>
                <Plus className="h-3.5 w-3.5" />
                {saving ? "Saving…" : editingId ? "Update variable" : "Create variable"}
              </BTButton>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default BTVariableComponent;
