"use client";

import { useEffect, useRef, useState } from "react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTSaveBar } from "../../shared/BTSaveBar";
import {
  BTField,
  BTNumberInput,
  BTRunButton,
  BTSelect,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_ARTICLE_READMODE_STORAGE_KEY,
  BT_ARTICLE_TEMPLATE,
  type BTArticleInput,
  type BTArticleOutput,
} from "./BTArticle.Prompt";
import { btRunArticle } from "./BTArticle.Server";
import { BTArticleOutputView } from "./BTArticle.Output";

const TOOL = btGetTool("article")!;

const EMPTY: BTArticleInput = {
  topic: "",
  angle: "",
  audience: "",
  tone: "Informative",
  lengthPreset: "medium",
  targetWords: 900,
  keywords: "",
  notes: "",
};

const PRESET_WORDS: Record<BTArticleInput["lengthPreset"], number> = {
  short: 500,
  medium: 900,
  long: 1600,
  custom: 900,
};

const ARTICLE_TONES = [
  "Informative",
  "Conversational",
  "Opinionated",
  "Technical",
  "Story-driven",
  "Academic",
];

const ARTICLE_LENGTH_PRESETS: BTArticleInput["lengthPreset"][] = [
  "short",
  "medium",
  "long",
  "custom",
];

function clearReadModeParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("readmode")) return;
  url.searchParams.delete("readmode");
  window.history.replaceState(
    null,
    "",
    `${url.pathname}${url.search}${url.hash}`,
  );
}

function normalizeReadModePayload(value: unknown): BTArticleInput | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const topic = typeof record.topic === "string" ? record.topic.trim() : "";
  if (!topic) return null;

  const text = (field: unknown, fallback: string) =>
    typeof field === "string"
      ? field.slice(0, BT_LIMITS.heavyTextField)
      : fallback;
  const tone =
    typeof record.tone === "string" && ARTICLE_TONES.includes(record.tone)
      ? record.tone
      : EMPTY.tone;
  const lengthPreset =
    typeof record.lengthPreset === "string" &&
    ARTICLE_LENGTH_PRESETS.includes(
      record.lengthPreset as BTArticleInput["lengthPreset"],
    )
      ? (record.lengthPreset as BTArticleInput["lengthPreset"])
      : EMPTY.lengthPreset;
  const rawWords =
    typeof record.targetWords === "number" && Number.isFinite(record.targetWords)
      ? Math.round(record.targetWords)
      : PRESET_WORDS[lengthPreset];

  return {
    topic: topic.slice(0, BT_LIMITS.textField),
    angle: text(record.angle, EMPTY.angle),
    audience: text(record.audience, EMPTY.audience),
    tone,
    lengthPreset,
    targetWords: Math.min(
      Math.max(rawWords, 200),
      BT_LIMITS.articleWords,
    ),
    keywords: text(record.keywords, EMPTY.keywords),
    notes: text(record.notes, EMPTY.notes),
  };
}

export function BTArticleComponent() {
  const [input, setInput] = useState<BTArticleInput>(EMPTY);
  const [output, setOutput] = useState<BTArticleOutput | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const readModeHandled = useRef(false);
  const ctx = useBTToolContext(TOOL, BT_ARTICLE_TEMPLATE, [
    "topic",
    "angle",
    "audience",
    "tone",
    "targetWords",
    "lengthPreset",
    "keywords",
    "notes",
  ]);

  const set = (patch: Partial<BTArticleInput>) =>
    setInput((previous) => ({ ...previous, ...patch }));

  const build = async (
    articleInput: BTArticleInput,
    options?: { clearReadMode?: boolean },
  ) => {
    setRunning(true);
    setError(null);
    try {
      setOutput(await btRunArticle(articleInput, ctx.context));
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
      if (options?.clearReadMode) clearReadModeParam();
    }
  };

  const run = () => void build(input);

  useEffect(() => {
    if (readModeHandled.current) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("readmode") !== "true") return;
    readModeHandled.current = true;

    let payload: unknown = null;
    try {
      const raw = window.localStorage.getItem(BT_ARTICLE_READMODE_STORAGE_KEY);
      window.localStorage.removeItem(BT_ARTICLE_READMODE_STORAGE_KEY);
      if (raw) payload = JSON.parse(raw);
    } catch {
      payload = null;
    }

    const prefilled = normalizeReadModePayload(payload);
    if (!prefilled) {
      clearReadModeParam();
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInput(prefilled);
    void build(prefilled, { clearReadMode: true });
    // Readmode is a one-shot handoff on mount; build/ctx are stable per render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
          <BTField label="Topic / working title" required>
            <BTTextInput
              value={input.topic}
              onChange={(event) => set({ topic: event.target.value })}
              maxLength={BT_LIMITS.textField}
              placeholder="e.g. Why local-first tools are winning"
            />
          </BTField>
          <BTField label="Angle">
            <BTTextArea
              value={input.angle}
              onChange={(event) => set({ angle: event.target.value })}
              className="min-h-20"
              placeholder="The take, thesis, or unusual lens for the article."
            />
          </BTField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Audience">
              <BTTextInput
                value={input.audience}
                onChange={(event) => set({ audience: event.target.value })}
                placeholder="Who is this for?"
              />
            </BTField>
            <BTField label="Tone">
              <BTSelect
                value={input.tone}
                onChange={(event) => set({ tone: event.target.value })}
                options={[
                  { value: "Informative", label: "Informative" },
                  { value: "Conversational", label: "Conversational" },
                  { value: "Opinionated", label: "Opinionated" },
                  { value: "Technical", label: "Technical" },
                  { value: "Story-driven", label: "Story-driven" },
                  { value: "Academic", label: "Academic" },
                ]}
              />
            </BTField>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Length">
              <BTSelect
                value={input.lengthPreset}
                onChange={(event) => {
                  const preset = event.target.value as BTArticleInput["lengthPreset"];
                  set({
                    lengthPreset: preset,
                    targetWords:
                      preset === "custom" ? input.targetWords : PRESET_WORDS[preset],
                  });
                }}
                options={[
                  { value: "short", label: "Short (~500 words)" },
                  { value: "medium", label: "Medium (~900 words)" },
                  { value: "long", label: "Long (~1600 words)" },
                  { value: "custom", label: "Custom word target" },
                ]}
              />
            </BTField>
            <BTField label="Target words" hint={`Max ${BT_LIMITS.articleWords}`}>
              <BTNumberInput
                value={input.targetWords}
                min={200}
                max={BT_LIMITS.articleWords}
                disabled={input.lengthPreset !== "custom"}
                onChange={(event) => set({ targetWords: Number(event.target.value) })}
              />
            </BTField>
          </div>
          <BTField label="Keywords">
            <BTTextInput
              value={input.keywords}
              onChange={(event) => set({ keywords: event.target.value })}
              placeholder="Comma-separated keywords to weave in naturally"
            />
          </BTField>
          <BTField label="Notes / sources">
            <BTTextArea
              value={input.notes}
              onChange={(event) => set({ notes: event.target.value })}
              className="min-h-24"
              placeholder="Facts, links, must-cover points, things to avoid…"
            />
          </BTField>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Build article"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        output ? (
          <BTArticleOutputView output={output} />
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
            title={output.title || input.topic}
            input={input as unknown as Record<string, unknown>}
            output={output as unknown as Record<string, unknown>}
            contentType="markdown"
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
          />
        ) : null
      }
    />
  );
}

export default BTArticleComponent;
