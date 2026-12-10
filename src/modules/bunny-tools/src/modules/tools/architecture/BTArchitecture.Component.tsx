"use client";

// BTArchitecture.Component.tsx — editable architecture template fields,
// structured generation, saved templates, and a streaming refinement chat.

import { useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowDown,
  ArrowUp,
  MessageSquare,
  Plus,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { btDB } from "../../../BTDatabase";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { btComposePrompt } from "../../../btFunctions.prompt";
import { btStructuredToMarkdown } from "../../../btFunctions.export";
import { btApiHeaders } from "../../../BTSecurity";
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
import type { BTLengthPreset } from "../../../types/BTTypes";
import {
  BT_ARCHITECTURE_CHAT_SYSTEM,
  BT_ARCHITECTURE_TEMPLATE,
  DEFAULT_ARCHITECTURE_FIELDS,
  type BTArchitectureFieldValue,
  type BTArchitectureInput,
  type BTArchitectureOutput,
} from "./BTArchitecture.Prompt";
import { btRunArchitecture } from "./BTArchitecture.Server";
import { BTArchitectureOutputView } from "./BTArchitecture.Output";

const TOOL = btGetTool("architecture")!;

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export function BTArchitectureComponent() {
  const [idea, setIdea] = useState("");
  const [fields, setFields] = useState<BTArchitectureFieldValue[]>(
    DEFAULT_ARCHITECTURE_FIELDS.map((field) => ({ ...field })),
  );
  const [output, setOutput] = useState<BTArchitectureOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatRunning, setChatRunning] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatAbort = useRef<AbortController | null>(null);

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
    setFields(
      template.fields.map((field) => ({
        label: field.label,
        value: "",
        guidance: field.guidance ?? field.hint,
        length: field.length,
      })),
    );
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
      setOutput(await btRunArchitecture(input, ctx.context));
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const sendChat = async () => {
    const content = chatInput.trim();
    if (!content || chatRunning) return;

    setChatRunning(true);
    setChatError(null);
    setChatInput("");

    const history = messages.filter((message) => message.content.trim().length > 0);
    setMessages([...history, { role: "user", content }]);
    setMessages((previous) => [...previous, { role: "assistant", content: "" }]);

    const composed = btComposePrompt(
      BT_ARCHITECTURE_CHAT_SYSTEM,
      "",
      ctx.context,
    );
    const architectureContext = output
      ? `\n\n## Current Architecture\n\n${btStructuredToMarkdown(
          output as unknown as Record<string, unknown>,
        )}`
      : "";

    const controller = new AbortController();
    chatAbort.current = controller;

    try {
      const response = await fetch("/api/bunny-tools/chat/stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...btApiHeaders(),
        },
        body: JSON.stringify({
          provider: ctx.context.aiConfig?.provider,
          model: ctx.context.aiConfig?.model,
          temperature: ctx.context.aiConfig?.temperature,
          messages: [
            {
              role: "system",
              content: `${composed.system}${architectureContext}`,
            },
            ...history,
            { role: "user", content },
          ],
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(payload?.error || `Streaming failed (${response.status}).`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("The browser could not read the stream.");
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((previous) => {
          const next = [...previous];
          const last = next[next.length - 1];
          if (last && last.role === "assistant") {
            next[next.length - 1] = {
              ...last,
              content: last.content + chunk,
            };
          }
          return next;
        });
      }
    } catch (streamError) {
      if ((streamError as Error).name === "AbortError") return;
      setChatError(btErrorMessage(streamError));
    } finally {
      setChatRunning(false);
      chatAbort.current = null;
    }
  };

  return (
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

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#5a4630]">
              Template fields ({fields.length}/{BT_LIMITS.architectureFields})
            </span>
            <BTButton variant="secondary" onClick={addField} disabled={fields.length >= BT_LIMITS.architectureFields}>
              <Plus className="h-3.5 w-3.5" /> Add field
            </BTButton>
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
          <BTArchitectureOutputView output={output} />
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
          />
        ) : null
      }
    >
      <section className="bt-card">
        <div className="bt-card-header flex items-center justify-between text-sm">
          <span className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-amber-600" />
            Refinement chat
          </span>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                chatAbort.current?.abort();
                setMessages([]);
              }}
              className="text-xs text-[#8a7960] underline"
            >
              clear
            </button>
          )}
        </div>
        <div className="bt-card-body flex flex-col gap-3">
          <div className="max-h-72 space-y-2 overflow-auto">
            {messages.length === 0 && (
              <p className="text-sm text-[#8a7960]">
                Generate an architecture, then ask about trade-offs, scaling, or
                improvements. Chat is ephemeral and is not saved.
              </p>
            )}
            {messages.map((message, index) => (
              <div
                key={index}
                className={`rounded-xl px-3 py-2 text-sm ${
                  message.role === "user"
                    ? "ml-auto max-w-[85%] bg-amber-500/15 text-[#4a3720]"
                    : "mr-auto max-w-[92%] bg-[#fbf7ef] text-[#3a2f22]"
                }`}
              >
                <p className="whitespace-pre-wrap">{message.content || "…"}</p>
              </div>
            ))}
          </div>
          {chatError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {chatError}
            </div>
          )}
          <div className="flex gap-2">
            <BTTextInput
              value={chatInput}
              onChange={(event) => setChatInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void sendChat();
                }
              }}
              placeholder="Ask about trade-offs, scaling, security…"
            />
            <BTButton onClick={sendChat} disabled={chatRunning || !chatInput.trim()}>
              <Send className="h-3.5 w-3.5" />
              {chatRunning ? "Streaming…" : "Send"}
            </BTButton>
          </div>
        </div>
      </section>
    </BTToolLayout>
  );
}

export default BTArchitectureComponent;
