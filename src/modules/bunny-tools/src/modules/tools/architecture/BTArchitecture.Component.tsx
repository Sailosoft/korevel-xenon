"use client";

// BTArchitecture.Component.tsx — editable architecture template fields,
// built-in templates, field ordering, structured generation, retained output
// versions, and a floating refinement bubble.

import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowDown,
  ArrowUp,
  ListTree,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { btDB } from "../../../BTDatabase";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTSaveBar } from "../../shared/BTSaveBar";
import {
  BTButton,
  BTField,
  BTNumberInput,
  BTRunButton,
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import type {
  BTArchitectureTemplate,
  BTLengthPreset,
  BTRunVersion,
} from "../../../types/BTTypes";
import {
  BT_ARCHITECTURE_TEMPLATE,
  DEFAULT_ARCHITECTURE_FIELDS,
  type BTArchitectureFieldValue,
  type BTArchitectureInput,
  type BTArchitectureOutput,
} from "./BTArchitecture.Prompt";
import { BT_ARCHITECTURE_BUILTIN_TEMPLATES } from "./BTArchitecture.Templates";
import { btRefineArchitecture, btRunArchitecture } from "./BTArchitecture.Server";
import { BTArchitectureOutputView } from "./BTArchitecture.Output";
import {
  BTArchitectureFieldOrderModal,
  type BTArchitectureFieldOrderItem,
} from "./BTArchitecture.FieldOrderModal";
import {
  BTArchitectureRefineBubble,
  type BTArchitectureRefineMessage,
} from "./BTArchitecture.RefineBubble";

const TOOL = btGetTool("architecture")!;

function nextVersionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `v-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function fieldsFromTemplate(template: BTArchitectureTemplate): BTArchitectureFieldValue[] {
  return template.fields.map((field) => ({
    label: field.label,
    value: "",
    guidance: field.guidance ?? field.hint,
    length: field.length,
  }));
}

export function BTArchitectureComponent() {
  const [idea, setIdea] = useState("");
  const [fields, setFields] = useState<BTArchitectureFieldValue[]>(
    DEFAULT_ARCHITECTURE_FIELDS.map((field) => ({ ...field })),
  );
  const [output, setOutput] = useState<BTArchitectureOutput | null>(null);
  const [versions, setVersions] = useState<BTRunVersion[]>([]);
  const [currentVersionId, setCurrentVersionId] = useState<string | undefined>();
  const [savedRunId, setSavedRunId] = useState<string | null>(null);
  const [builtinTemplateId, setBuiltinTemplateId] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState("");
  const [fieldsModalOpen, setFieldsModalOpen] = useState(false);
  const [refineMessages, setRefineMessages] = useState<BTArchitectureRefineMessage[]>([]);
  const [refineRunning, setRefineRunning] = useState(false);
  const [refineError, setRefineError] = useState<string | null>(null);

  const templates =
    useLiveQuery(
      () => btDB.architectureTemplates.orderBy("name").toArray(),
      [],
    ) ?? [];

  const ctx = useBTToolContext(TOOL, BT_ARCHITECTURE_TEMPLATE, ["idea"]);

  const input = useMemo<BTArchitectureInput>(
    () => ({ idea, fields }),
    [idea, fields],
  );

  const updateField = (index: number, patch: Partial<BTArchitectureFieldValue>) => {
    setFields((previous) =>
      previous.map((field, fieldIndex) =>
        fieldIndex === index ? { ...field, ...patch } : field,
      ),
    );
  };

  const addField = () => {
    if (fields.length >= BT_LIMITS.architectureFields) return;
    setFields((previous) => [
      ...previous,
      { label: "New field", value: "", guidance: "", length: undefined },
    ]);
  };

  const setFieldLength = (index: number, preset: string) => {
    if (!preset) {
      updateField(index, { length: undefined });
      return;
    }
    const currentWords = fields[index]?.length?.words ?? 300;
    updateField(index, {
      length: {
        preset: preset as BTLengthPreset,
        words: preset === "custom" ? currentWords : undefined,
      },
    });
  };

  const setCustomWords = (index: number, words: number) => {
    updateField(index, { length: { preset: "custom", words } });
  };

  const removeField = (index: number) => {
    setFields((previous) => previous.filter((_, fieldIndex) => fieldIndex !== index));
  };

  const moveField = (index: number, direction: -1 | 1) => {
    setFields((previous) => {
      const next = [...previous];
      const target = index + direction;
      if (target < 0 || target >= next.length) return previous;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const applyFieldOrder = (items: BTArchitectureFieldOrderItem[]) => {
    setFields((previous) =>
      items
        .map((item) => {
          const original = previous[item.originalIndex];
          if (!original) return null;
          return { ...original, label: item.label.trim() || original.label };
        })
        .filter((field): field is BTArchitectureFieldValue => field !== null),
    );
    setFieldsModalOpen(false);
  };

  const applyTemplate = (template: BTArchitectureTemplate) => {
    setFields(fieldsFromTemplate(template));
  };

  const loadBuiltinTemplate = (id: string) => {
    setBuiltinTemplateId(id);
    const template = BT_ARCHITECTURE_BUILTIN_TEMPLATES.find((item) => item.id === id);
    if (template) applyTemplate(template);
  };

  const saveTemplate = async () => {
    if (!templateName.trim()) {
      setError("Name the template before saving.");
      return;
    }
    try {
      await btDB.architectureTemplatesRepo.create({
        name: templateName.trim(),
        fields: fields.map((field, index) => ({
          id: `field-${index}`,
          label: field.label,
          hint: field.guidance ? field.guidance.slice(0, 80) : undefined,
          guidance: field.guidance,
          length: field.length,
        })),
      });
      setTemplateName("");
    } catch (saveError) {
      setError(btErrorMessage(saveError));
    }
  };

  const loadTemplate = (id: string) => {
    const template = templates.find((item) => item.id === id);
    if (!template) return;
    applyTemplate(template);
  };

  const deleteTemplate = async (id: string) => {
    try {
      await btDB.architectureTemplatesRepo.delete(id);
    } catch (deleteError) {
      setError(btErrorMessage(deleteError));
    }
  };

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const result = await btRunArchitecture(input, ctx.context);
      const versionId = nextVersionId();
      setOutput(result);
      setVersions([
        {
          id: versionId,
          createdAt: new Date().toISOString(),
          label: "Initial draft",
          output: result as unknown as Record<string, unknown>,
        },
      ]);
      setCurrentVersionId(versionId);
      setSavedRunId(null);
      setRefineMessages([]);
      setRefineError(null);
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const refine = async (instruction: string) => {
    if (!output) {
      setRefineError("Generate an architecture first.");
      throw new Error("Generate an architecture first.");
    }
    setRefineRunning(true);
    setRefineError(null);
    const history = refineMessages.filter((message) => message.content.trim().length > 0);
    setRefineMessages((previous) => [...previous, { role: "user", content: instruction }]);
    try {
      const result = await btRefineArchitecture({
        output,
        instruction,
        history,
        context: ctx.context,
      });
      const versionId = nextVersionId();
      const nextVersion: BTRunVersion = {
        id: versionId,
        createdAt: new Date().toISOString(),
        label: instruction.length > 48 ? `${instruction.slice(0, 48)}…` : instruction,
        instruction,
        output: result.output as unknown as Record<string, unknown>,
      };
      setOutput(result.output);
      setVersions((previous) => [...previous, nextVersion]);
      setCurrentVersionId(versionId);
      setRefineMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            result.changeSummary.length > 0
              ? result.changeSummary.map((item) => `- ${item}`).join("\n")
              : "Updated the architecture.",
        },
      ]);
    } catch (refineErr) {
      setRefineError(btErrorMessage(refineErr));
      throw refineErr;
    } finally {
      setRefineRunning(false);
    }
  };

  const restoreVersion = (version: BTRunVersion) => {
    if (version.output && typeof version.output === "object") {
      setOutput(version.output as unknown as BTArchitectureOutput);
    }
    setCurrentVersionId(version.id);
  };

  return (
    <>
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
            <BTField label="Business idea / concept" required>
              <BTTextArea
                value={idea}
                onChange={(event) => setIdea(event.target.value)}
                maxLength={BT_LIMITS.textField}
                className="min-h-32"
                placeholder="Describe the product, users, and the problem it solves…"
              />
            </BTField>

            <BTField label="Start from a template" hint="Built-in presets or your saved templates.">
              <BTSelect
                value={builtinTemplateId}
                onChange={(event) => loadBuiltinTemplate(event.target.value)}
                options={[
                  { value: "", label: "Choose a built-in template…" },
                  ...BT_ARCHITECTURE_BUILTIN_TEMPLATES.map((template) => ({
                    value: template.id,
                    label: template.name,
                  })),
                ]}
              />
            </BTField>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#5a4630]">
                Template fields ({fields.length}/{BT_LIMITS.architectureFields})
              </span>
              <div className="flex items-center gap-1.5">
                <BTButton variant="secondary" onClick={() => setFieldsModalOpen(true)}>
                  <ListTree className="h-3.5 w-3.5" /> Adjust fields
                </BTButton>
                <BTButton
                  variant="secondary"
                  onClick={addField}
                  disabled={fields.length >= BT_LIMITS.architectureFields}
                >
                  <Plus className="h-3.5 w-3.5" /> Add field
                </BTButton>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {fields.map((field, index) => (
                <div key={index} className="rounded-lg border border-[#ece2d0] bg-[#fffdf8] p-2">
                  <div className="flex items-center gap-1">
                    <BTTextInput
                      value={field.label}
                      onChange={(event) => updateField(index, { label: event.target.value })}
                      className="flex-1 text-xs font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => moveField(index, -1)}
                      className="rounded p-1 text-[#8a7960] hover:bg-amber-50"
                      title="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveField(index, 1)}
                      className="rounded p-1 text-[#8a7960] hover:bg-amber-50"
                      title="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeField(index)}
                      className="rounded p-1 text-rose-600 hover:bg-rose-50"
                      title="Remove field"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <BTTextArea
                    value={field.guidance ?? ""}
                    onChange={(event) =>
                      updateField(index, { guidance: event.target.value })
                    }
                    className="mt-1 min-h-10 text-xs"
                    placeholder="Guidance for this section (leave blank to let the model derive it)."
                  />
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <BTSelect
                      value={field.length?.preset ?? ""}
                      onChange={(event) => setFieldLength(index, event.target.value)}
                      className="w-auto text-xs"
                      options={[
                        { value: "", label: "Default length" },
                        { value: "small", label: "Small" },
                        { value: "medium", label: "Medium" },
                        { value: "long", label: "Long" },
                        { value: "custom", label: "Custom" },
                      ]}
                    />
                    {field.length?.preset === "custom" && (
                      <label className="flex items-center gap-1 text-[11px] text-[#7a6547]">
                        Words
                        <BTNumberInput
                          value={field.length.words ?? 300}
                          min={40}
                          max={BT_LIMITS.customWordTarget}
                          onChange={(event) =>
                            setCustomWords(index, Number(event.target.value))
                          }
                          className="w-24 text-xs"
                        />
                      </label>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-[#ece2d0] bg-white p-2">
              <div className="flex flex-wrap items-center gap-2">
                <BTTextInput
                  value={templateName}
                  onChange={(event) => setTemplateName(event.target.value)}
                  placeholder="Template name"
                  className="min-w-[140px] flex-1 text-xs"
                />
                <BTButton variant="secondary" onClick={saveTemplate}>
                  <Save className="h-3.5 w-3.5" /> Save template
                </BTButton>
              </div>
              {templates.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {templates.map((template) => (
                    <span
                      key={template.id}
                      className="flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-1 text-[11px] text-[#7a6547]"
                    >
                      <button
                        type="button"
                        onClick={() => loadTemplate(template.id)}
                        className="hover:underline"
                      >
                        {template.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTemplate(template.id)}
                        className="text-rose-500"
                        title="Delete template"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <BTRunButton
                running={running}
                onClick={run}
                label="Generate architecture"
                missingVariables={ctx.missingVariables}
              />
            </div>
          </>
        }
        output={
          output ? (
            <div className="flex flex-col gap-3">
              {versions.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8a7960]">
                    Versions
                  </span>
                  {versions.map((version, index) => {
                    const active = version.id === currentVersionId;
                    return (
                      <button
                        key={version.id}
                        type="button"
                        onClick={() => restoreVersion(version)}
                        title={version.instruction || version.label}
                        className={`max-w-[180px] truncate rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          active
                            ? "bg-amber-500 text-[#2a2118]"
                            : "bg-amber-500/10 text-[#7a6547] hover:bg-amber-500/20"
                        }`}
                      >
                        v{index + 1}: {version.label}
                      </button>
                    );
                  })}
                </div>
              )}
              <BTArchitectureOutputView output={output} />
            </div>
          ) : (
            <div className="flex min-h-48 items-center justify-center p-6 text-sm text-[#8a7960]">
              Run the tool to see output here.
            </div>
          )
        }
        saveBar={
          output ? (
            <BTSaveBar
              tool={TOOL}
              title={output.title}
              input={input as unknown as Record<string, unknown>}
              output={output as unknown as Record<string, unknown>}
              contentType="markdown"
              context={ctx.context}
              agentId={ctx.agentId}
              skillIds={ctx.skillIds}
              versions={versions}
              currentVersionId={currentVersionId}
              savedRunId={savedRunId}
              onSaved={(run) => setSavedRunId(run.id)}
            />
          ) : null
        }
      />

      {fieldsModalOpen && (
        <BTArchitectureFieldOrderModal
          open
          fields={fields.map((field) => ({ label: field.label }))}
          onApply={applyFieldOrder}
          onClose={() => setFieldsModalOpen(false)}
        />
      )}

      <BTArchitectureRefineBubble
        disabled={!output}
        running={refineRunning}
        error={refineError}
        messages={refineMessages}
        onRefine={refine}
      />
    </>
  );
}

export default BTArchitectureComponent;
