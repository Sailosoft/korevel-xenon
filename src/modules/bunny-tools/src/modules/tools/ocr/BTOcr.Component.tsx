"use client";

// BTOcr.Component.tsx — image-first OCR: extract structured records from images
// via /api/bunny-tools/ocr/extract, with text paste as an optional fallback.

import { useRef, useState } from "react";
import { ImagePlus, ScanText, Upload, X } from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage } from "../../../btFunctions";
import { btToCsv } from "../../../btFunctions.export";
import {
  btDataUrlBytes,
  btPrepareImageFile,
} from "../../../btFunctions.image";
import { btApiHeaders } from "../../../BTSecurity";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTOutputView } from "../../shared/BTOutputView";
import { BTSaveBar } from "../../shared/BTSaveBar";
import {
  BTButton,
  BTField,
  BTRunButton,
  BTTextArea,
  BTTextInput,
} from "../../shared/BTForm";
import {
  BT_OCR_TEMPLATE,
  type BTOcrInput,
  type BTOcrResult,
} from "./BTOcr.Prompt";
import { btRunOcrText } from "./BTOcr.Server";

const TOOL = btGetTool("ocr")!;
const KNOWN_VALUES = ["targetFields"];

interface OcrImage {
  id: string;
  name: string;
  dataUrl: string;
}

export function BTOcrComponent() {
  const [input, setInput] = useState<BTOcrInput>({ text: "", targetFields: "" });
  const [images, setImages] = useState<OcrImage[]>([]);
  const [output, setOutput] = useState<BTOcrResult | null>(null);
  const [running, setRunning] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const textFileRef = useRef<HTMLInputElement>(null);
  const ctx = useBTToolContext(TOOL, BT_OCR_TEMPLATE, KNOWN_VALUES);

  const csv = output ? btToCsv(output.columns, output.rows) : null;

  const addImages = async (files: FileList | null) => {
    if (!files) return;
    setError(null);
    const next: OcrImage[] = [];
    for (const file of Array.from(files)) {
      if (images.length + next.length >= BT_LIMITS.maxImages) {
        setError(`At most ${BT_LIMITS.maxImages} images per run.`);
        break;
      }
      if (/pdf/i.test(file.type) || /\.pdf$/i.test(file.name)) {
        setError("PDFs are not supported. Convert the page to an image first.");
        continue;
      }
      try {
        const dataUrl = await btPrepareImageFile(file);
        if (btDataUrlBytes(dataUrl) > BT_LIMITS.maxImageDataUrlBytes) {
          setError(`"${file.name}" is still too large after resizing.`);
          continue;
        }
        next.push({
          id: `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
          name: file.name,
          dataUrl,
        });
      } catch (imageError) {
        setError(btErrorMessage(imageError));
      }
    }
    setImages((previous) => [...previous, ...next]);
  };

  const readTextFile = async (file: File | undefined) => {
    if (!file) return;
    if (/pdf/i.test(file.type) || /\.pdf$/i.test(file.name)) {
      setError("PDFs are not supported.");
      return;
    }
    const text = await file.text();
    setInput((previous) => ({
      ...previous,
      text:
        (previous.text ? `${previous.text}\n\n` : "") +
        text.slice(0, BT_LIMITS.heavyTextField),
    }));
  };

  const run = async () => {
    if (!input.text.trim() && images.length === 0) {
      setError("Add at least one image (or paste text).");
      return;
    }
    setRunning(true);
    setError(null);
    try {
      if (images.length > 0) {
        const response = await fetch("/api/bunny-tools/ocr/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...btApiHeaders() },
          body: JSON.stringify({
            images: images.map((image) => image.dataUrl),
            text: input.text,
            targetFields: input.targetFields,
            provider: ctx.context.aiConfig?.provider,
            model: ctx.context.aiConfig?.model,
          }),
        });
        const payload = (await response.json().catch(() => null)) as
          | (BTOcrResult & { error?: string })
          | null;
        if (!response.ok) {
          throw new Error(payload?.error || `Extraction failed (${response.status}).`);
        }
        setOutput({
          columns: payload?.columns ?? [],
          rows: payload?.rows ?? [],
          notes: payload?.notes ?? "",
        });
      } else {
        setOutput(await btRunOcrText(input, ctx.context));
      }
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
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
          <BTField
            label="Target fields"
            hint="Comma-separated; leave blank to auto-detect columns."
          >
            <BTTextInput
              value={input.targetFields}
              onChange={(event) =>
                setInput((previous) => ({
                  ...previous,
                  targetFields: event.target.value,
                }))
              }
              placeholder="name, invoice number, total, date"
            />
          </BTField>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              void addImages(event.dataTransfer.files);
            }}
            onClick={() => imageRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
              dragging
                ? "border-amber-500 bg-amber-50"
                : "border-[#ece2d0] bg-[#fbf7ef] hover:border-amber-300"
            }`}
          >
            <ImagePlus className="h-9 w-9 text-amber-500" />
            <p className="text-sm font-semibold text-[#2a2118]">
              Drag and drop images here
            </p>
            <p className="text-[11px] text-[#8a7960]">
              PNG, JPG, WEBP, GIF · {images.length}/{BT_LIMITS.maxImages} added ·
              PDFs not supported
            </p>
            <BTButton
              variant="primary"
              onClick={(event) => {
                event.stopPropagation();
                imageRef.current?.click();
              }}
            >
              <ImagePlus className="h-3.5 w-3.5" /> Add images
            </BTButton>
          </div>
          <input
            ref={imageRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(event) => {
              void addImages(event.target.files);
              event.target.value = "";
            }}
          />

          {images.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {images.map((image) => (
                <div
                  key={image.id}
                  className="relative overflow-hidden rounded-lg border border-[#ece2d0] bg-white"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.dataUrl}
                    alt={image.name}
                    className="h-20 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setImages((previous) =>
                        previous.filter((item) => item.id !== image.id),
                      )
                    }
                    className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
                    aria-label={`Remove ${image.name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                  <p className="truncate px-1 py-1 text-[10px] text-[#7a6547]">
                    {image.name}
                  </p>
                </div>
              ))}
            </div>
          )}

          <details className="rounded-xl border border-[#ece2d0] bg-white p-3">
            <summary className="cursor-pointer text-xs font-semibold text-[#5a4630]">
              Optional: paste text instead
            </summary>
            <div className="mt-3 flex flex-col gap-2">
              <BTTextArea
                value={input.text}
                onChange={(event) =>
                  setInput((previous) => ({
                    ...previous,
                    text: event.target.value,
                  }))
                }
                maxLength={BT_LIMITS.heavyTextField}
                className="min-h-32"
                placeholder="Paste text, or upload a .txt/.md file."
              />
              <div>
                <BTButton
                  variant="secondary"
                  onClick={() => textFileRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" /> Text file
                </BTButton>
                <input
                  ref={textFileRef}
                  type="file"
                  accept=".txt,.md,.markdown,text/plain,text/markdown"
                  className="hidden"
                  onChange={(event) => readTextFile(event.target.files?.[0])}
                />
              </div>
            </div>
          </details>

          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Extract records"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        <>
          <BTOutputView
            output={csv}
            contentType="csv"
            emptyMessage="Add images, then extract records."
          />
          {output?.notes && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-[#7a6547]">
              <ScanText className="mr-1 inline h-3 w-3" />
              {output.notes}
            </p>
          )}
        </>
      }
      saveBar={
        output && csv ? (
          <BTSaveBar
            tool={TOOL}
            title={input.targetFields ? `OCR: ${input.targetFields}` : "OCR extraction"}
            input={{ text: input.text.slice(0, 4000), targetFields: input.targetFields }}
            output={csv}
            contentType="csv"
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
          />
        ) : null
      }
    />
  );
}

export default BTOcrComponent;
