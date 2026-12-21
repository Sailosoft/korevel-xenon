"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Search, X } from "lucide-react";
import {
  btGoogleEmbedSearchUrl,
  btGoogleSearchUrl,
} from "../../btFunctions";

export interface BTGoogleSearchModalProps {
  query: string | null;
  onClose: () => void;
}

export function BTGoogleSearchModal({
  query,
  onClose,
}: BTGoogleSearchModalProps) {
  if (query === null) return null;
  return (
    <BTGoogleSearchModalInner
      key={query}
      initialQuery={query}
      onClose={onClose}
    />
  );
}

function BTGoogleSearchModalInner({
  initialQuery,
  onClose,
}: {
  initialQuery: string;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(initialQuery);
  const [active, setActive] = useState(initialQuery);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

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
              const next = draft.trim();
              if (!next) return;
              setActive(next);
              setLoading(true);
            }}
          >
            <Search className="h-4 w-4 flex-shrink-0 text-amber-600" />
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Search…"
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
          Google blocked embedding — use “Open in new tab”.
        </div>

        {active ? (
          <div className="relative min-h-[70vh] flex-1 bg-white">
            {loading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/80">
                <Loader2 className="h-5 w-5 animate-spin text-amber-500" />
              </div>
            )}
            <iframe
              key={active}
              src={btGoogleEmbedSearchUrl(active)}
              title={`Google search results for ${active}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onLoad={() => setLoading(false)}
              className="h-full min-h-[70vh] w-full border-0 bg-white"
            />
          </div>
        ) : (
          <div className="flex min-h-[70vh] flex-1 items-center justify-center text-sm text-[#8a7960]">
            Enter a keyword to search.
          </div>
        )}
      </div>
    </div>
  );
}

export default BTGoogleSearchModal;
