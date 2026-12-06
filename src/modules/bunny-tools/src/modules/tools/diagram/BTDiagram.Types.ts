// BTDiagram.Types.ts — structured diagram config + Mermaid translation.
// Pure/client-safe so the component can render and export without a server hop.

export type BTDiagramType =
  | "flowchart"
  | "sequence"
  | "class"
  | "er"
  | "state"
  | "mindmap";

export type BTDiagramDirection = "TB" | "TD" | "BT" | "RL" | "LR";

export interface BTDiagramNode {
  id: string;
  label: string;
  /** Optional semantic kind, e.g. process / decision / database / participant. */
  kind?: string;
}

export interface BTDiagramEdge {
  source: string;
  target: string;
  label?: string;
}

export interface BTDiagramConfig {
  type: BTDiagramType;
  direction: BTDiagramDirection;
  title: string;
  nodes: BTDiagramNode[];
  edges: BTDiagramEdge[];
}

export const BT_DIAGRAM_TYPES: Array<{ value: BTDiagramType; label: string }> = [
  { value: "flowchart", label: "Flowchart" },
  { value: "sequence", label: "Sequence" },
  { value: "class", label: "Class" },
  { value: "er", label: "ER diagram" },
  { value: "state", label: "State" },
  { value: "mindmap", label: "Mind map" },
];

export const BT_DIAGRAM_DIRECTIONS: Array<{
  value: BTDiagramDirection;
  label: string;
}> = [
  { value: "TD", label: "Top → down" },
  { value: "TB", label: "Top → bottom" },
  { value: "LR", label: "Left → right" },
  { value: "RL", label: "Right → left" },
  { value: "BT", label: "Bottom → top" },
];

/** Mermaid-safe identifier. */
export function btDiagramId(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!cleaned) return fallback;
  return /^[0-9]/.test(cleaned) ? `n_${cleaned}` : cleaned;
}

/** Escape text used inside Mermaid labels. */
function mermaidText(raw: string): string {
  return raw.replace(/"/g, "'").replace(/\n+/g, " ").trim();
}

/** Translate a structured diagram config to Mermaid source. */
export function btToMermaid(config: BTDiagramConfig): string {
  const nodes = config.nodes ?? [];
  const edges = config.edges ?? [];
  const idMap = new Map<string, string>();
  nodes.forEach((node, index) => {
    idMap.set(node.id, btDiagramId(node.id, `n${index + 1}`));
  });

  const resolve = (id: string) => idMap.get(id) ?? btDiagramId(id, "node");
  const title = config.title?.trim();

  switch (config.type) {
    case "sequence": {
      const lines = ["sequenceDiagram"];
      if (title) lines.push(`  title ${mermaidText(title)}`);
      for (const node of nodes) {
        lines.push(`  participant ${resolve(node.id)} as ${mermaidText(node.label)}`);
      }
      for (const edge of edges) {
        const label = edge.label ? `: ${mermaidText(edge.label)}` : "";
        lines.push(`  ${resolve(edge.source)}->>${resolve(edge.target)}${label}`);
      }
      return lines.join("\n");
    }

    case "class": {
      const lines = ["classDiagram"];
      for (const node of nodes) {
        lines.push(`  class ${resolve(node.id)}["${mermaidText(node.label)}"]`);
      }
      for (const edge of edges) {
        const label = edge.label ? ` : ${mermaidText(edge.label)}` : "";
        lines.push(`  ${resolve(edge.source)} --> ${resolve(edge.target)}${label}`);
      }
      return lines.join("\n");
    }

    case "er": {
      const lines = ["erDiagram"];
      for (const node of nodes) {
        lines.push(`  ${resolve(node.id)} { string value }`);
      }
      for (const edge of edges) {
        const label = mermaidText(edge.label ?? "relates");
        lines.push(`  ${resolve(edge.source)} ||--o{ ${resolve(edge.target)} : "${label}"`);
      }
      return lines.join("\n");
    }

    case "state": {
      const lines = ["stateDiagram-v2", `  direction ${config.direction}`];
      for (const node of nodes) {
        lines.push(`  state "${mermaidText(node.label)}" as ${resolve(node.id)}`);
      }
      for (const edge of edges) {
        const label = edge.label ? ` : ${mermaidText(edge.label)}` : "";
        lines.push(`  ${resolve(edge.source)} --> ${resolve(edge.target)}${label}`);
      }
      return lines.join("\n");
    }

    case "mindmap": {
      const lines = ["mindmap", `  root((${mermaidText(title || "Diagram")}))`];
      for (const node of nodes) {
        lines.push(`    ${mermaidText(node.label)}`);
      }
      return lines.join("\n");
    }

    case "flowchart":
    default: {
      const lines = [`flowchart ${config.direction}`];
      if (title) lines.push(`  %% ${mermaidText(title)}`);
      for (const node of nodes) {
        const id = resolve(node.id);
        const label = mermaidText(node.label);
        switch ((node.kind ?? "").toLowerCase()) {
          case "decision":
          case "choice":
            lines.push(`  ${id}{"${label}"}`);
            break;
          case "database":
          case "data":
            lines.push(`  ${id}[("${label}")]`);
            break;
          case "terminator":
          case "start":
          case "end":
            lines.push(`  ${id}(["${label}"])`);
            break;
          case "circle":
            lines.push(`  ${id}(("${label}"))`);
            break;
          default:
            lines.push(`  ${id}["${label}"]`);
        }
      }
      for (const edge of edges) {
        const label = edge.label ? `|${mermaidText(edge.label)}| ` : " ";
        lines.push(`  ${resolve(edge.source)} -->${label}${resolve(edge.target)}`);
      }
      return lines.join("\n");
    }
  }
}

/** Normalize an AI-returned diagram into the safe, capped config shape. */
export function btNormalizeDiagram(
  raw: Record<string, unknown>,
  maxNodes = 50,
  maxEdges = 100,
): BTDiagramConfig {
  const allowedTypes: BTDiagramType[] = [
    "flowchart",
    "sequence",
    "class",
    "er",
    "state",
    "mindmap",
  ];
  const allowedDirections: BTDiagramDirection[] = ["TB", "TD", "BT", "RL", "LR"];

  const type = allowedTypes.includes(raw.type as BTDiagramType)
    ? (raw.type as BTDiagramType)
    : "flowchart";
  const direction = allowedDirections.includes(
    raw.direction as BTDiagramDirection,
  )
    ? (raw.direction as BTDiagramDirection)
    : "TD";

  const nodes = Array.isArray(raw.nodes)
    ? (raw.nodes as Array<Record<string, unknown>>)
        .filter((node) => node && typeof node === "object")
        .slice(0, maxNodes)
        .map((node, index) => ({
          id:
            typeof node.id === "string" && node.id.trim()
              ? node.id.trim()
              : `n${index + 1}`,
          label:
            typeof node.label === "string" && node.label.trim()
              ? node.label.trim()
              : `Node ${index + 1}`,
          kind: typeof node.kind === "string" ? node.kind : undefined,
        }))
    : [];

  const known = new Set(nodes.map((node) => node.id));
  const edges = Array.isArray(raw.edges)
    ? (raw.edges as Array<Record<string, unknown>>)
        .filter(
          (edge) =>
            edge &&
            typeof edge === "object" &&
            typeof edge.source === "string" &&
            typeof edge.target === "string" &&
            known.has(edge.source) &&
            known.has(edge.target),
        )
        .slice(0, maxEdges)
        .map((edge) => ({
          source: edge.source as string,
          target: edge.target as string,
          label: typeof edge.label === "string" ? edge.label : undefined,
        }))
    : [];

  return {
    type,
    direction,
    title: typeof raw.title === "string" ? raw.title : "",
    nodes,
    edges,
  };
}
