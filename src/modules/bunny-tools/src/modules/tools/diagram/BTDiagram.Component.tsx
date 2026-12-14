"use client";

// BTDiagram.Component.tsx — description → structured config → live Mermaid.

import { useMemo, useState } from "react";
import { FileImage, FileJson } from "lucide-react";
import { btGetTool } from "../../catalog/BTCatalog.tools";
import { BT_LIMITS, btErrorMessage, btSlugify } from "../../../btFunctions";
import {
  btDownloadJson,
  btDownloadText,
  btExportFilename,
} from "../../../btFunctions.export";
import { useBTToolContext } from "../../shared/BTToolContext.Hooks";
import { BTToolContextBar } from "../../shared/BTToolContextBar";
import { BTToolLayout } from "../../shared/BTToolLayout";
import { BTOutputView } from "../../shared/BTOutputView";
import { BTSaveBar } from "../../shared/BTSaveBar";
import {
  BTButton,
  BTField,
  BTRunButton,
  BTSelect,
  BTTextArea,
} from "../../shared/BTForm";
import {
  BT_DIAGRAM_TEMPLATE,
  type BTDiagramInput,
} from "./BTDiagram.Prompt";
import {
  BT_DIAGRAM_COMPLEXITIES,
  BT_DIAGRAM_COMPLEXITY_DEFAULT,
  BT_DIAGRAM_DIRECTIONS,
  BT_DIAGRAM_TYPES,
  btToMermaid,
  type BTDiagramConfig,
} from "./BTDiagram.Types";
import { btRunDiagram } from "./BTDiagram.Server";

const TOOL = btGetTool("diagram")!;
const KNOWN_VALUES = [
  "description",
  "diagramType",
  "direction",
  "complexity",
  "splitProcesses",
];

const EMPTY: BTDiagramInput = {
  description: "",
  diagramType: "flowchart",
  direction: "TD",
  complexity: BT_DIAGRAM_COMPLEXITY_DEFAULT,
  splitProcesses: false,
};

export function BTDiagramComponent() {
  const [input, setInput] = useState<BTDiagramInput>(EMPTY);
  const [diagrams, setDiagrams] = useState<BTDiagramConfig[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const [downloadingSvg, setDownloadingSvg] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_DIAGRAM_TEMPLATE, KNOWN_VALUES);

  const config = diagrams[Math.min(activeIndex, Math.max(0, diagrams.length - 1))] ?? null;
  const mermaid = useMemo(() => (config ? btToMermaid(config) : ""), [config]);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const result = await btRunDiagram(input, ctx.context);
      setDiagrams(result.diagrams);
      setActiveIndex(0);
    } catch (runError) {
      setError(btErrorMessage(runError));
    } finally {
      setRunning(false);
    }
  };

  const downloadSvg = async () => {
    if (!config || !mermaid) return;
    setDownloadingSvg(true);
    setError(null);
    const renderId = `bt-svg-export-${Date.now()}`;
    try {
      const mermaidModule = await import("mermaid");
      const mermaidLib = mermaidModule.default;
      mermaidLib.initialize({
        startOnLoad: false,
        theme: "default",
        securityLevel: "loose",
        suppressErrorRendering: true,
      });
      const { svg } = await mermaidLib.render(renderId, mermaid);
      if (!svg || svg.includes('class="error-text"')) {
        throw new Error("The diagram could not be exported to SVG.");
      }
      btDownloadText(
        `${btSlugify(config.title || "diagram")}.svg`,
        svg,
        "image/svg+xml;charset=utf-8",
      );
    } catch (svgError) {
      setError(btErrorMessage(svgError));
    } finally {
      document.getElementById(`d${renderId}`)?.remove();
      setDownloadingSvg(false);
    }
  };

  const savedOutput =
    diagrams.length > 1 ? { diagrams } : mermaid;
  const savedTitle = config?.title || "Diagram";
  const combinedMermaid =
    diagrams.length > 1
      ? diagrams
          .map((diagram) => `%% ${diagram.title || "Diagram"}\n${btToMermaid(diagram)}`)
          .join("\n\n")
      : undefined;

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
          <BTField label="Diagram description" required>
            <BTTextArea
              value={input.description}
              onChange={(event) =>
                setInput((previous) => ({
                  ...previous,
                  description: event.target.value,
                }))
              }
              maxLength={BT_LIMITS.textField}
              className="min-h-56"
              placeholder="Describe the system: request flow, components, data stores, and interactions…"
            />
          </BTField>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BTField label="Diagram type">
              <BTSelect
                value={input.diagramType}
                onChange={(event) =>
                  setInput((previous) => ({
                    ...previous,
                    diagramType: event.target.value,
                  }))
                }
                options={BT_DIAGRAM_TYPES}
              />
            </BTField>
            <BTField label="Direction">
              <BTSelect
                value={input.direction}
                onChange={(event) =>
                  setInput((previous) => ({
                    ...previous,
                    direction: event.target.value,
                  }))
                }
                options={BT_DIAGRAM_DIRECTIONS}
              />
            </BTField>
          </div>
          <BTField label="Complexity / size" hint="Optional — controls diagram length.">
            <BTSelect
              value={input.complexity ?? BT_DIAGRAM_COMPLEXITY_DEFAULT}
              onChange={(event) =>
                setInput((previous) => ({
                  ...previous,
                  complexity: event.target.value,
                }))
              }
              options={BT_DIAGRAM_COMPLEXITIES.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
            />
          </BTField>
          <label className="flex items-center gap-2 text-xs font-medium text-[#5a4630]">
            <input
              type="checkbox"
              checked={Boolean(input.splitProcesses)}
              onChange={(event) =>
                setInput((previous) => ({
                  ...previous,
                  splitProcesses: event.target.checked,
                }))
              }
              className="accent-amber-500"
            />
            Generate a separate diagram for each process described
          </label>
          <div className="flex justify-end">
            <BTRunButton
              running={running}
              onClick={run}
              label="Build diagram"
              missingVariables={ctx.missingVariables}
            />
          </div>
        </>
      }
      output={
        <div className="bt-diagram-surface min-h-56">
          {diagrams.length > 1 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {diagrams.map((item, itemIndex) => (
                <button
                  key={`${item.title}-${itemIndex}`}
                  type="button"
                  onClick={() => setActiveIndex(itemIndex)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                    itemIndex === activeIndex
                      ? "bg-amber-500 text-[#2a2118]"
                      : "bg-amber-500/10 text-[#7a6547] hover:bg-amber-500/20"
                  }`}
                >
                  {item.title || `Diagram ${itemIndex + 1}`}
                </button>
              ))}
            </div>
          )}
          <BTOutputView
            output={mermaid || null}
            contentType="mermaid"
            emptyMessage="Describe a diagram and run the tool."
          />
        </div>
      }
      toolbar={
        config ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8a7960]">
            <span>
              {diagrams.length > 1 ? `${activeIndex + 1}/${diagrams.length} · ` : ""}
              {config.nodes.length} node(s) · {config.edges.length} edge(s) ·{" "}
              {config.type} · {config.direction}
            </span>
            <div className="flex items-center gap-1.5">
              <BTButton
                variant="secondary"
                onClick={downloadSvg}
                disabled={downloadingSvg || !mermaid}
              >
                <FileImage className="h-3.5 w-3.5" />
                {downloadingSvg ? "SVG…" : "SVG"}
              </BTButton>
              <BTButton
                variant="secondary"
                onClick={() =>
                  btDownloadJson(
                    btExportFilename(config.title || "diagram", "json"),
                    diagrams.length > 1 ? { diagrams } : config,
                  )
                }
              >
                <FileJson className="h-3.5 w-3.5" /> JSON
              </BTButton>
            </div>
          </div>
        ) : null
      }
      saveBar={
        config ? (
          <BTSaveBar
            tool={TOOL}
            title={savedTitle}
            input={input as unknown as Record<string, unknown>}
            output={savedOutput as unknown as Record<string, unknown> | string}
            contentType="mermaid"
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
            exportText={combinedMermaid}
          />
        ) : null
      }
    />
  );
}

export default BTDiagramComponent;
