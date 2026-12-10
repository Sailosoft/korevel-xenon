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
  BT_DIAGRAM_DIRECTIONS,
  BT_DIAGRAM_TYPES,
  btToMermaid,
  type BTDiagramConfig,
} from "./BTDiagram.Types";
import { btRunDiagram } from "./BTDiagram.Server";

const TOOL = btGetTool("diagram")!;
const KNOWN_VALUES = ["description", "diagramType", "direction"];

const EMPTY: BTDiagramInput = {
  description: "",
  diagramType: "flowchart",
  direction: "TD",
};

export function BTDiagramComponent() {
  const [input, setInput] = useState<BTDiagramInput>(EMPTY);
  const [config, setConfig] = useState<BTDiagramConfig | null>(null);
  const [running, setRunning] = useState(false);
  const [downloadingSvg, setDownloadingSvg] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ctx = useBTToolContext(TOOL, BT_DIAGRAM_TEMPLATE, KNOWN_VALUES);

  const mermaid = useMemo(() => (config ? btToMermaid(config) : ""), [config]);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const result = await btRunDiagram(input, ctx.context);
      setConfig(result);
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
                    config,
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
            title={config.title || "Diagram"}
            input={input as unknown as Record<string, unknown>}
            output={mermaid}
            contentType="mermaid"
            context={ctx.context}
            agentId={ctx.agentId}
            skillIds={ctx.skillIds}
          />
        ) : null
      }
    />
  );
}

export default BTDiagramComponent;
