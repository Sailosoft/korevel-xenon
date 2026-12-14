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

export type BTDiagramComplexity = "compact" | "balanced" | "detailed";

export const BT_DIAGRAM_COMPLEXITIES: Array<{
  value: BTDiagramComplexity;
  label: string;
  maxNodes: number;
  maxEdges: number;
  instruction: string;
}> = [
  {
    value: "compact",
    label: "Compact (about 5–10 nodes)",
    maxNodes: 10,
    maxEdges: 20,
    instruction: "Keep it compact and high-level: about 5–10 nodes.",
  },
  {
    value: "balanced",
    label: "Balanced (about 10–25 nodes)",
    maxNodes: 25,
    maxEdges: 50,
    instruction: "Balance clarity and detail: about 10–25 nodes.",
  },
  {
    value: "detailed",
    label: "Detailed (about 25–40 nodes)",
    maxNodes: 40,
    maxEdges: 80,
    instruction:
      "Be thorough and detailed: about 25–40 nodes, including supporting components and flows.",
  },
];

export const BT_DIAGRAM_COMPLEXITY_DEFAULT: BTDiagramComplexity = "balanced";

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

export interface BTDiagramCollection {
  diagrams: BTDiagramConfig[];
}

export function btDiagramComplexity(
  value?: string,
): (typeof BT_DIAGRAM_COMPLEXITIES)[number] {
  return (
    BT_DIAGRAM_COMPLEXITIES.find((item) => item.value === value) ??
    BT_DIAGRAM_COMPLEXITIES[1]
  );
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

// Keywords that Mermaid's parsers treat as syntax rather than identifiers.
// A node id equal to one of these (most notably "end", which closes a
// flowchart subgraph) makes an otherwise valid diagram fail to parse, so such
// ids are prefixed below.
const MERMAID_RESERVED = new Set([
  "end",
  "graph",
  "flowchart",
  "subgraph",
  "direction",
  "class",
  "classdef",
  "click",
  "style",
  "linkstyle",
  "default",
  "note",
  "state",
  "participant",
  "actor",
  "title",
  "loop",
  "alt",
  "else",
  "opt",
  "par",
  "and",
  "rect",
  "critical",
  "break",
  "box",
  "activate",
  "deactivate",
  "autonumber",
  "hide",
  "left",
  "right",
  "of",
  "as",
  "call",
  "callback",
  "href",
  "interpolate",
  "shape",
  "accTitle",
  "accDescr",
]);

/** Mermaid-safe identifier. */
export function btDiagramId(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!cleaned) return fallback;
  const candidate = /^[0-9]/.test(cleaned) ? `n_${cleaned}` : cleaned;
  return MERMAID_RESERVED.has(candidate.toLowerCase())
    ? `n_${candidate}`
    : candidate;
}

/** Collapse control characters and whitespace into a single line. */
function mermaidText(raw: unknown): string {
  return String(raw ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Text safe inside a double-quoted Mermaid label: "..." */
function quotedText(raw: unknown, fallback: string): string {
  return (mermaidText(raw) || fallback).replace(/"/g, "'");
}

/** Text safe in unquoted positions (edge labels, aliases, messages). */
function plainText(raw: unknown): string {
  return mermaidText(raw).replace(/[;|]/g, "-");
}

/**
 * Text safe as a mindmap node. Mindmap treats brackets/braces as shape
 * syntax, so they are flattened to spaces to avoid accidental shapes or
 * parse errors.
 */
function mindmapText(raw: unknown, fallback: string): string {
  return (
    mermaidText(raw)
      .replace(/[()[\]{}]/g, " ")
      .replace(/\s+/g, " ")
      .replace(/^::/, "")
      .trim() || fallback
  );
}

/** Translate a structured diagram config to Mermaid source. */
export function btToMermaid(config: BTDiagramConfig): string {
  const nodes = config.nodes ?? [];
  const edges = config.edges ?? [];
  const idMap = new Map<string, string>();
  const usedIds = new Set<string>();
  nodes.forEach((node, index) => {
    if (idMap.has(node.id)) return;
    const base = btDiagramId(node.id, `n${index + 1}`);
    let id = base;
    let suffix = 2;
    while (usedIds.has(id)) id = `${base}_${suffix++}`;
    usedIds.add(id);
    idMap.set(node.id, id);
  });

  const resolve = (id: string) => idMap.get(id) ?? btDiagramId(id, "node");
  const title = mermaidText(config.title);
  // State diagrams only accept TB/BT/RL/LR — "TD" is not valid there and
  // would otherwise abort the whole render.
  const stateDirection = config.direction === "TD" ? "TB" : config.direction;

  switch (config.type) {
    case "sequence": {
      const lines = ["sequenceDiagram"];
      if (title) lines.push(`  title ${title}`);
      for (const node of nodes) {
        lines.push(`  participant ${resolve(node.id)} as ${quotedText(node.label, node.id)}`);
      }
      for (const edge of edges) {
        const text = plainText(edge.label);
        const label = text ? `: ${text}` : "";
        lines.push(`  ${resolve(edge.source)}->>${resolve(edge.target)}${label}`);
      }
      return lines.join("\n");
    }

    case "class": {
      const lines = ["classDiagram"];
      for (const node of nodes) {
        lines.push(`  class ${resolve(node.id)}["${quotedText(node.label, node.id)}"]`);
      }
      for (const edge of edges) {
        const text = plainText(edge.label);
        const label = text ? ` : ${text}` : "";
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
        const label = quotedText(edge.label ?? "relates", "relates");
        lines.push(`  ${resolve(edge.source)} ||--o{ ${resolve(edge.target)} : "${label}"`);
      }
      return lines.join("\n");
    }

    case "state": {
      const lines = ["stateDiagram-v2", `  direction ${stateDirection}`];
      for (const node of nodes) {
        lines.push(`  state "${quotedText(node.label, node.id)}" as ${resolve(node.id)}`);
      }
      for (const edge of edges) {
        const text = plainText(edge.label);
        const label = text ? ` : ${text}` : "";
        lines.push(`  ${resolve(edge.source)} --> ${resolve(edge.target)}${label}`);
      }
      return lines.join("\n");
    }

    case "mindmap": {
      const lines = ["mindmap", `  root((${mindmapText(title, "Diagram")}))`];
      for (const node of nodes) {
        lines.push(`    ${mindmapText(node.label, node.id)}`);
      }
      return lines.join("\n");
    }

    case "flowchart":
    default: {
      const lines = [`flowchart ${config.direction}`];
      if (title) lines.push(`  %% ${title}`);
      for (const node of nodes) {
        const id = resolve(node.id);
        const label = quotedText(node.label, node.id);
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
        const text = plainText(edge.label);
        const label = text ? `|${text}| ` : " ";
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
