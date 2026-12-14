"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Search, X } from "lucide-react";
import {
  btGoogleEmbedSearchUrl,
  btGoogleSearchUrl,
} from "../../../btFunctions";

export interface BTDoctorSearchModalProps {
  query: string | null;
  onClose: () => void;
}

const FALLBACK_LINKS: Array<{ label: string; href: (query: string) => string }> = [
  {
    label: "Google",
    href: (query) => btGoogleSearchUrl(query),
  },
  {
    label: "MedlinePlus",
    href: (query) =>
      `https://medlineplus.gov/search/?query=${encodeURIComponent(query)}`,
  },
  {
    label: "Mayo Clinic",
    href: (query) =>
      `https://www.mayoclinic.org/search/search-results?q=${encodeURIComponent(query)}`,
  },
  {
    label: "NHS",
    href: (query) =>
      `https://www.nhs.uk/search/results?q=${encodeURIComponent(query)}`,
  },
  {
    label: "PubMed",
    href: (query) =>
      `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}`,
  },
];

export function BTDoctorSearchModal({
  query,
  onClose,
}: BTDoctorSearchModalProps) {
  const [draft, setDraft] = useState(query ?? "");
  const [active, setActive] = useState(query ?? "");

  useEffect(() => {
    if (query === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [query, onClose]);

  if (query === null) return null;

  const openExternal = (href: string) => {
    window.open(href, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex h-[90vh] max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#ece2d0] bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Search ${active}`}
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-[#ece2d0] px-4 py-3">
          <form
            className="flex min-w-[220px] flex-1 items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setActive(draft.trim());
            }}
          >
            <Search className="h-4 w-4 flex-shrink-0 text-amber-600" />
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Search a health keyword…"
              className="bt-focus w-full rounded-lg border border-[#ece2d0] bg-[#fbf7ef] px-3 py-2 text-sm text-[#2a2118]"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-[#2a2118] hover:bg-amber-400 disabled:opacity-50"
            >
              Go
            </button>
          </form>
          <button
            type="button"
            onClick={() => openExternal(btGoogleSearchUrl(active))}
            className="flex items-center gap-1.5 rounded-lg border border-[#ece2d0] px-3 py-2 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open in new tab
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#7a6547] hover:bg-[#f1e8d8]"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[#f1e8d8] bg-amber-50/70 px-4 py-2 text-[11px] text-[#7a6547]">
          Search terms are sent to Google. If the frame is blank or refused,
          Google blocked embedding — use “Open in new tab” or one of the trusted
          sources below.
        </div>

        {active ? (
          <iframe
            key={active}
            src={btGoogleEmbedSearchUrl(active)}
            title={`Google search results for ${active}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="min-h-[70vh] w-full flex-1 border-0 bg-white"
          />
        ) : (
          <div className="flex min-h-[70vh] flex-1 items-center justify-center text-sm text-[#8a7960]">
            Enter a keyword to search.
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-[#ece2d0] px-4 py-2">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8a7960]">
            Trusted sources
          </span>
          {FALLBACK_LINKS.map((link) => (
            <button
              key={link.label}
              type="button"
              onClick={() => openExternal(link.href(active))}
              className="flex items-center gap-1 rounded-full border border-[#ece2d0] bg-white px-2.5 py-1 text-[11px] text-[#5a4630] hover:bg-amber-50"
            >
              {link.label}
              <ExternalLink className="h-3 w-3" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default BTDoctorSearchModal;
