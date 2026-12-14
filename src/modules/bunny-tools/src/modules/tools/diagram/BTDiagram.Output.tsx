"use client";

import { useMemo, useState } from "react";
import { BTOutputView } from "../../shared/BTOutputView";
import { btToMermaid, type BTDiagramCollection, type BTDiagramConfig } from "./BTDiagram.Types";

function isCollection(value: unknown): value is BTDiagramCollection {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    Array.isArray((value as BTDiagramCollection).diagrams)
  );
}

function isConfig(value: unknown): value is BTDiagramConfig {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    Array.isArray((value as BTDiagramConfig).nodes) &&
    Array.isArray((value as BTDiagramConfig).edges)
  );
}

export interface BTDiagramOutputViewProps {
  output: BTDiagramCollection | BTDiagramConfig | string;
}

export function BTDiagramOutputView({ output }: BTDiagramOutputViewProps) {
  const initial = useMemo(() => {
    if (isCollection(output)) return output.diagrams;
    if (isConfig(output)) return [output];
    return [];
  }, [output]);
  const [active, setActive] = useState(0);

  if (initial.length === 0) {
    const raw = typeof output === "string" ? output : null;
    return (
      <div className="bt-diagram-surface min-h-56">
        <BTOutputView output={raw} contentType="mermaid" />
      </div>
    );
  }

  const index = Math.min(active, initial.length - 1);
  const config = initial[index];
  const mermaid = btToMermaid(config);

  return (
    <div className="flex flex-col gap-2">
      {initial.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {initial.map((item, itemIndex) => (
            <button
              key={`${item.title}-${itemIndex}`}
              type="button"
              onClick={() => setActive(itemIndex)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                itemIndex === index
                  ? "bg-amber-500 text-[#2a2118]"
                  : "bg-amber-500/10 text-[#7a6547] hover:bg-amber-500/20"
              }`}
            >
              {item.title || `Diagram ${itemIndex + 1}`}
            </button>
          ))}
        </div>
      )}
      <div className="bt-diagram-surface min-h-56">
        <BTOutputView output={mermaid} contentType="mermaid" />
      </div>
    </div>
  );
}

export default BTDiagramOutputView;
