"use client";

// BTStructuredView.tsx — renderers for the `BTOutputSection[]` layer used by
// redesigned tool outputs. Sections dispatch on `contentType`, and the copy
// helper is shared by per-tool output components.
//
// `bubble` and `list` store newline-separated items; `json` stores a
// `JSON.stringify(...)` payload; `markdown` stores markdown text.

import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { registerBuiltinAdapters, RenderView } from "@/src/modules/render";
import type { BTOutputSection } from "../../types/BTTypes";
import { btCopyText } from "../../btFunctions.export";

let btStructuredAdaptersRegistered = false;

/** Split newline-separated section content into trimmed, non-empty items. */
export function btSectionItems(content: string): string[] {
  return content
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export interface BTSectionListProps {
  sections: BTOutputSection[];
  className?: string;
  renderBubbleActions?: (
    section: BTOutputSection,
    item: string,
  ) => ReactNode;
}

export function BTSectionList({
  sections,
  className = "",
  renderBubbleActions,
}: BTSectionListProps) {
  useEffect(() => {
    if (btStructuredAdaptersRegistered) return;
    registerBuiltinAdapters();
    btStructuredAdaptersRegistered = true;
  }, []);

  if (sections.length === 0) {
    return (
      <p className="text-sm text-[#8a7960]">No sections to display yet.</p>
    );
  }

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {sections.map((section, index) => (
        <section
          key={`${section.title}-${index}`}
          className="rounded-xl border border-[#ece2d0] bg-white p-4"
        >
          <h3 className="mb-2 text-sm font-semibold text-[#2a2118]">
            {section.title}
          </h3>
          <BTSectionContent
            section={section}
            renderBubbleActions={renderBubbleActions}
          />
        </section>
      ))}
    </div>
  );
}

function BTSectionContent({
  section,
  renderBubbleActions,
}: {
  section: BTOutputSection;
  renderBubbleActions?: (
    section: BTOutputSection,
    item: string,
  ) => ReactNode;
}) {
  if (section.contentType === "markdown") {
    return <RenderView format="markdown" content={section.content} />;
  }
  if (section.contentType === "json") {
    return <RenderView format="json" content={section.content} />;
  }

  const items = btSectionItems(section.content);
  if (items.length === 0) {
    return <p className="text-xs text-[#8a7960]">None.</p>;
  }

  if (section.contentType === "bubble") {
    return (
      <div className="flex flex-wrap gap-1.5">
        {items.map((item, index) => {
          const actions = renderBubbleActions?.(section, item);
          return (
            <span
              key={`${item}-${index}`}
              className={`inline-flex items-center gap-1.5 rounded-full bg-amber-100/70 py-1 pl-2.5 text-xs text-[#5a4630] ${
                actions ? "pr-1" : "pr-2.5"
              }`}
            >
              {item}
              {actions}
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((item, index) => (
        <li
          key={`${item}-${index}`}
          className="flex items-start gap-2 text-sm text-[#5a4630]"
        >
          <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export interface BTInlineCopyButtonProps {
  text: string;
  label?: string;
  className?: string;
}

export function BTInlineCopyButton({
  text,
  label = "Copy",
  className = "",
}: BTInlineCopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (await btCopyText(text)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5a4630] transition-colors hover:bg-amber-50 ${className}`}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied" : label}
    </button>
  );
}

export default BTSectionList;
