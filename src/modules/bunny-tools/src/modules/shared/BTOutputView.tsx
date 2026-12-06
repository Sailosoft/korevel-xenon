"use client";

// BTOutputView — dispatch saved/generated content to the right renderer.
//
// Calls `registerBuiltinAdapters()` once so the render registry (markdown,
// mermaid, csv, json, plain, codeblock) is available even before the render
// module's own entry points run.

import { useEffect } from "react";
import { registerBuiltinAdapters, RenderView } from "@/src/modules/render";
import type { RenderFormat } from "@/src/modules/render";
import type { BTSavedContentType } from "../../types/BTTypes";
import { btOutputToText } from "../../btFunctions.export";

let btAdaptersRegistered = false;

export interface BTOutputViewProps {
  output: unknown;
  contentType: BTSavedContentType;
  emptyMessage?: string;
}

function btFormatFor(contentType: BTSavedContentType): RenderFormat {
  switch (contentType) {
    case "markdown":
      return "markdown";
    case "mermaid":
      return "mermaid";
    case "csv":
      return "csv";
    case "json":
      return "json";
    case "sql":
      return "codeblock";
    default:
      return "plain";
  }
}

export function BTOutputView({
  output,
  contentType,
  emptyMessage = "Run the tool to see output here.",
}: BTOutputViewProps) {
  useEffect(() => {
    if (btAdaptersRegistered) return;
    registerBuiltinAdapters();
    btAdaptersRegistered = true;
  }, []);

  if (output === null || output === undefined) {
    return (
      <div className="flex min-h-48 items-center justify-center p-6 text-sm text-[#8a7960]">
        {emptyMessage}
      </div>
    );
  }

  const text = btOutputToText(
    output as Record<string, unknown> | string,
    contentType,
  );
  if (!text.trim()) {
    return (
      <div className="flex min-h-48 items-center justify-center p-6 text-sm text-[#8a7960]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="max-h-[70vh] min-h-48 overflow-auto">
      <RenderView format={btFormatFor(contentType)} content={text} />
    </div>
  );
}

export default BTOutputView;
