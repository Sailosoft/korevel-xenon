"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Maximize2, RotateCw } from "lucide-react";
import { btSlugify } from "../../../btFunctions";
import { btDownloadText } from "../../../btFunctions.export";
import { BTModal } from "../../shared/BTModal";
import { btBuildAppPreviewHtml } from "./BTAppEditor.Patch";
import type { BTAppEditorFiles } from "./BTAppEditor.Types";

export interface BTAppEditorPreviewProps {
  files: BTAppEditorFiles;
  title: string;
  height?: number;
}

export function BTAppEditorPreview({
  files,
  title,
  height = 420,
}: BTAppEditorPreviewProps) {
  const [previewKey, setPreviewKey] = useState(0);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const previewHtml = useMemo(() => btBuildAppPreviewHtml(files), [files]);

  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (event.data && event.data.type === "bt-app-error") {
        setPreviewError(String(event.data.message ?? "Runtime error"));
      }
    };
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, []);

  const refresh = () => {
    setPreviewError(null);
    setPreviewKey((value) => value + 1);
  };

  const downloadHtml = () => {
    btDownloadText(
      `${btSlugify(title || "app-editor")}.html`,
      previewHtml,
      "text/html;charset=utf-8",
    );
  };

  return (
    <>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#5a4630]">Output</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={refresh}
              className="flex items-center gap-1 rounded-lg border border-[#ece2d0] bg-white px-2 py-1 text-[11px] text-[#5a4630] hover:bg-amber-50"
            >
              <RotateCw className="h-3 w-3" /> Refresh
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-1 rounded-lg border border-[#ece2d0] bg-white px-2 py-1 text-[11px] text-[#5a4630] hover:bg-amber-50"
            >
              <Maximize2 className="h-3 w-3" /> Large view
            </button>
            <button
              type="button"
              onClick={downloadHtml}
              className="flex items-center gap-1 rounded-lg border border-[#ece2d0] bg-white px-2 py-1 text-[11px] text-[#5a4630] hover:bg-amber-50"
            >
              <Download className="h-3 w-3" /> Download HTML
            </button>
          </div>
        </div>
        {previewError && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700">
            {previewError}
          </p>
        )}
        <iframe
          key={previewKey}
          title="App preview"
          sandbox="allow-scripts allow-forms allow-modals"
          srcDoc={previewHtml}
          style={{ height }}
          className="w-full rounded-xl border border-[#ece2d0] bg-white"
        />
      </div>

      <BTModal
        open={modalOpen}
        title={title ? `App preview — ${title}` : "App preview"}
        onClose={() => setModalOpen(false)}
        className="max-w-[96vw]"
        footer={
          <>
            <button
              type="button"
              onClick={refresh}
              className="flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-3 py-1.5 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
            >
              <RotateCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={downloadHtml}
              className="flex items-center gap-1.5 rounded-lg border border-[#ece2d0] bg-white px-3 py-1.5 text-xs font-medium text-[#5a4630] hover:bg-amber-50"
            >
              <Download className="h-3.5 w-3.5" /> Download HTML
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-[#2a2118] hover:bg-amber-400"
            >
              Close
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-2">
          {previewError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700">
              {previewError}
            </p>
          )}
          <iframe
            key={`large-${previewKey}`}
            title="Large app preview"
            sandbox="allow-scripts allow-forms allow-modals"
            srcDoc={previewHtml}
            className="h-[75vh] w-full rounded-xl border border-[#ece2d0] bg-white"
          />
        </div>
      </BTModal>
    </>
  );
}

export default BTAppEditorPreview;
