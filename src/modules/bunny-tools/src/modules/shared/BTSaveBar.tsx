"use client";

// BTSaveBar — Copy / Download / Save to Library for the current result.
// Save is the only path that writes to BunnyToolsDataDB.

import { useState } from "react";
import { Check, Copy, Download, Library } from "lucide-react";
import type {
  BTRunContext,
  BTSavedContentType,
  BTToolMeta,
} from "../../types/BTTypes";
import {
  btCopyText,
  btDownloadText,
  btExportFilename,
  btExportFormat,
  btOutputToText,
} from "../../btFunctions.export";
import { btDefaultRunTitle, btErrorMessage } from "../../btFunctions";
import { btSaveRun } from "../library/BTLibrary.Repository";

export interface BTSaveBarProps {
  tool: BTToolMeta;
  title?: string;
  input: Record<string, unknown>;
  output: Record<string, unknown> | string;
  contentType: BTSavedContentType;
  context?: BTRunContext;
  agentId?: string | null;
  skillIds?: string[];
  disabled?: boolean;
}

export function BTSaveBar({
  tool,
  title,
  input,
  output,
  contentType,
  context,
  agentId,
  skillIds,
  disabled,
}: BTSaveBarProps) {
  const [copied, setCopied] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const text = btOutputToText(output, contentType);
  const resolvedTitle = title?.trim() || btDefaultRunTitle(tool, input);

  const handleCopy = async () => {
    if (await btCopyText(text)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const handleDownload = () => {
    const { mime } = btExportFormat(contentType);
    btDownloadText(btExportFilename(resolvedTitle, contentType), text, mime);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await btSaveRun({
        toolId: tool.id,
        title: resolvedTitle,
        input,
        output,
        contentType,
        context,
        agentId,
        skillIds,
      });
      setSavedAt(new Date().toLocaleTimeString());
    } catch (saveError) {
      setError(btErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-[#ece2d0] pt-3">
      <button
        type="button"
        onClick={handleCopy}
        disabled={disabled}
        className="flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-3 py-1.5 text-xs font-medium text-[#5a4630] transition-colors hover:bg-amber-50 disabled:opacity-50"
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? "Copied" : "Copy"}
      </button>
      <button
        type="button"
        onClick={handleDownload}
        disabled={disabled}
        className="flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-3 py-1.5 text-xs font-medium text-[#5a4630] transition-colors hover:bg-amber-50 disabled:opacity-50"
      >
        <Download className="h-3.5 w-3.5" />
        Download
      </button>
      <button
        type="button"
        onClick={handleSave}
        disabled={disabled || saving}
        className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-[#2a2118] transition-colors hover:bg-amber-400 disabled:opacity-50"
      >
        <Library className="h-3.5 w-3.5" />
        {saving ? "Saving…" : "Save to Library"}
      </button>
      {savedAt && (
        <span className="text-[11px] text-green-600">Saved at {savedAt}</span>
      )}
      {error && <span className="text-[11px] text-rose-600">{error}</span>}
    </div>
  );
}

export default BTSaveBar;
