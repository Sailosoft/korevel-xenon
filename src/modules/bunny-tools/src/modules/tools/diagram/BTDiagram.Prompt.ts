// BTDiagram.Prompt.ts — prompt text for the Diagram builder.

export interface BTDiagramInput {
  description: string;
  diagramType: string;
  direction: string;
  complexity?: string;
  splitProcesses?: boolean;
}

export const BT_DIAGRAM_SYSTEM = `You are a diagram architect. Convert a natural-language description into a small, correct structured diagram. Use only the nodes and edges needed to explain the idea. Node ids must be short and unique (letters, numbers, underscores). Every edge source and target must reference an existing node id. Do not invent unrelated components.`;

export const BT_DIAGRAM_TEMPLATE = `Create a {{diagramType}} diagram laid out {{direction}}.

Description:
{{description}}

Complexity: {{complexity}}
Split into separate process diagrams: {{splitProcesses}}

Rules:
- Keep it focused: at most 50 nodes and 100 edges.
- Node ids are stable identifiers; labels are human-readable.
- For flowcharts, set each node kind to one of process, decision, database, terminator, input, output, or document.
- For sequence diagrams, each node is a participant and each edge is a message.
- Every edge must reference existing node ids.
- When "Split into separate process diagrams" is true, identify each distinct process/flow in the description and return one diagram per process (up to 8), each with a clear process title.
- When false, return exactly one diagram.`;
