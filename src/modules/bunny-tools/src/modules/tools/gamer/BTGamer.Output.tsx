"use client";

// BTGamer.Output.tsx — tabbed game concepts with a progression timeline and
// chip groups for mechanics, MVP, and risks.

import { useState } from "react";
import { Check, Copy, ExternalLink, Info } from "lucide-react";
import {
  BT_GEMINI_PROMPT_EXTENSION_URL,
  btGeminiPromptUrl,
} from "../../../btFunctions";
import { btCopyText } from "../../../btFunctions.export";
import type {
  BTGamerDetail,
  BTGamerIdeaConcept,
  BTGamerOutput,
} from "./BTGamer.Prompt";

function DetailGroup({
  title,
  items,
  tone,
}: {
  title: string;
  items: BTGamerDetail[];
  tone: string;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#8a7960]">
        {title}
      </h4>
      <div className="flex flex-col gap-1.5">
        {items.map((item, index) => (
          <div
            key={`${item.name}-${index}`}
            className={`rounded-lg px-3 py-2 ${tone}`}
          >
            {item.name && (
              <p className="text-sm font-medium text-[#2a2118]">{item.name}</p>
            )}
            {item.description && (
              <p className="mt-0.5 text-xs text-[#5a4630]">
                {item.description}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function GeminiPromptBox({ prompt }: { prompt: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-[11px] font-semibold uppercase tracking-wide text-violet-800">
          Generate this game with AI
        </h4>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={async () => {
              if (await btCopyText(prompt)) {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1600);
              }
            }}
            className="flex items-center gap-1 rounded-lg border border-violet-200 bg-white px-2 py-1 text-[11px] font-medium text-violet-800 hover:bg-violet-100"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied" : "Copy prompt"}
          </button>
          <a
            href={btGeminiPromptUrl(prompt)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 rounded-lg bg-violet-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-violet-500"
          >
            <ExternalLink className="h-3 w-3" /> Open in Gemini
          </a>
        </div>
      </div>
      <p className="mt-2 whitespace-pre-wrap rounded-lg bg-white p-2 text-xs text-[#5a4630]">
        {prompt}
      </p>
      <p className="mt-2 flex items-start gap-1.5 text-[11px] text-[#7a6547]">
        <Info className="mt-0.5 h-3 w-3 flex-shrink-0" />
        <span>
          To auto-fill the prompt in Gemini from the link, install the{" "}
          <a
            href={BT_GEMINI_PROMPT_EXTENSION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-violet-700 underline"
          >
            Gemini URL Prompt extension
          </a>
          . Without it, Gemini opens normally — use Copy prompt and paste it.
        </span>
      </p>
    </div>
  );
}

function IdeaDetail({ idea }: { idea: BTGamerIdeaConcept }) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-base font-bold text-[#2a2118]">
          {idea.concept || "Untitled concept"}
        </h3>
        {idea.coreLoop && (
          <p className="mt-1 rounded-lg bg-amber-50 px-3 py-2 text-sm text-[#5a4630]">
            <span className="font-semibold text-amber-800">Core loop: </span>
            {idea.coreLoop}
          </p>
        )}
      </div>

      {idea.progression.length > 0 && (
        <div>
          <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#8a7960]">
            Progression
          </h4>
          <ol className="relative flex flex-col gap-3 border-l-2 border-amber-200 pl-5">
            {idea.progression.map((stage, index) => (
              <li key={`${stage.stage}-${index}`} className="relative">
                <span className="absolute -left-[27px] flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-[#2a2118]">
                  {index + 1}
                </span>
                <p className="text-sm font-semibold text-[#2a2118]">
                  {stage.stage}
                </p>
                <p className="text-xs text-[#8a7960]">{stage.description}</p>
              </li>
            ))}
          </ol>
        </div>
      )}

      <DetailGroup
        title="Mechanics"
        items={idea.mechanics}
        tone="bg-amber-50"
      />
      <DetailGroup title="MVP" items={idea.mvp} tone="bg-emerald-50" />
      <DetailGroup title="Risks" items={idea.risks} tone="bg-rose-50" />

      {idea.contentPlan.length > 0 && (
        <div>
          <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#8a7960]">
            Content plan
          </h4>
          <ul className="flex flex-col gap-1">
            {idea.contentPlan.map((item, index) => (
              <li
                key={`${item}-${index}`}
                className="flex items-start gap-2 text-sm text-[#5a4630]"
              >
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {idea.geminiPrompt && <GeminiPromptBox prompt={idea.geminiPrompt} />}
    </div>
  );
}

export interface BTGamerOutputViewProps {
  output: BTGamerOutput;
}

export function BTGamerOutputView({ output }: BTGamerOutputViewProps) {
  const [active, setActive] = useState(0);

  if (output.ideas.length === 0) {
    return <p className="text-sm text-[#8a7960]">No concepts returned.</p>;
  }

  const safeIndex = Math.min(active, output.ideas.length - 1);
  const idea = output.ideas[safeIndex];

  return (
    <div className="flex flex-col gap-4">
      {output.ideas.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {output.ideas.map((item, index) => {
            const isActive = index === safeIndex;
            return (
              <button
                key={`${item.concept}-${index}`}
                type="button"
                onClick={() => setActive(index)}
                className={`max-w-[220px] truncate rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-amber-500 text-[#2a2118]"
                    : "bg-amber-500/10 text-[#7a6547] hover:bg-amber-500/20"
                }`}
              >
                {index + 1}. {item.concept || `Concept ${index + 1}`}
              </button>
            );
          })}
        </div>
      )}
      <div className="rounded-xl border border-[#ece2d0] bg-white p-4">
        <IdeaDetail idea={idea} />
      </div>
    </div>
  );
}

export default BTGamerOutputView;
