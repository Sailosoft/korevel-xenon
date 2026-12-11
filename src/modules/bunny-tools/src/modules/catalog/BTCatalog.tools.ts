// BTCatalog.tools.ts — client-safe metadata registry for all Bunny Tools.
//
// This file must never import a server module ("use server", Helix services,
// Dexie databases). It is imported by client components, the internal catalog,
// and the shell sidebar. Only types and lucide icon components are allowed.

import {
  Brain,
  Briefcase,
  Building2,
  Database,
  Gamepad2,
  Lightbulb,
  Mail,
  Map,
  Music,
  Network,
  ScanText,
  Stethoscope,
} from "lucide-react";
import type { BTToolMeta } from "@/src/modules/bunny-tools/src/types/BTTypes";

export const BT_TOOLS: BTToolMeta[] = [
  {
    id: "email",
    name: "BunnyToolEmail",
    shortName: "Email",
    description:
      "Rewrite a draft email for a target audience and tone and return a subject, body, change summary, and alternatives.",
    category: "writing",
    route: "/modules/bunny-tools/email",
    icon: Mail,
    accent: "from-amber-400 to-yellow-300",
    mode: "structured",
    supportsAgent: true,
    supportsSkills: true,
    supportsVariables: true,
    savedContentType: "markdown",
  },
  {
    id: "diagram",
    name: "BunnyToolDiagram",
    shortName: "Diagram",
    description:
      "Turn a description into a structured diagram config and translate it to Mermaid for live rendering.",
    category: "engineering",
    route: "/modules/bunny-tools/diagram",
    icon: Network,
    accent: "from-orange-400 to-amber-300",
    mode: "structured",
    supportsAgent: true,
    supportsSkills: true,
    supportsVariables: true,
    savedContentType: "mermaid",
  },
  {
    id: "job-posting",
    name: "BunnyToolJobPosting",
    shortName: "Job Posting",
    description:
      "Deconstruct a job posting into requirements, pain points, red flags, keyword coverage, and a counter-resume.",
    category: "analysis",
    route: "/modules/bunny-tools/job-posting",
    icon: Briefcase,
    accent: "from-rose-400 to-orange-300",
    mode: "structured",
    supportsAgent: true,
    supportsSkills: true,
    supportsVariables: true,
    savedContentType: "markdown",
  },
  {
    id: "architecture",
    name: "BunnyToolArchitecture",
    shortName: "Architecture",
    description:
      "Generate a system architecture against editable template fields, then refine trade-offs in a streaming chat panel.",
    category: "engineering",
    route: "/modules/bunny-tools/architecture",
    icon: Building2,
    accent: "from-amber-500 to-orange-400",
    mode: "structured-chat",
    supportsAgent: true,
    supportsSkills: true,
    supportsVariables: true,
    savedContentType: "markdown",
    supportsChat: true,
  },
  {
    id: "mock-data",
    name: "BunnyToolMockData",
    shortName: "Mock Data",
    description:
      "Suggest table fields and generate realistic rows, exported as CSV or PostgreSQL INSERT statements.",
    category: "engineering",
    route: "/modules/bunny-tools/mock-data",
    icon: Database,
    accent: "from-yellow-500 to-lime-400",
    mode: "structured",
    supportsAgent: true,
    supportsSkills: true,
    supportsVariables: true,
    savedContentType: "csv",
  },
  {
    id: "ocr",
    name: "BunnyToolOcr",
    shortName: "OCR",
    description:
      "Extract structured records from pasted text, plain-text files, or images using a target field schema.",
    category: "analysis",
    route: "/modules/bunny-tools/ocr",
    icon: ScanText,
    accent: "from-amber-400 to-orange-300",
    mode: "structured",
    supportsAgent: true,
    supportsSkills: true,
    supportsVariables: true,
    savedContentType: "csv",
  },
  {
    id: "brainstorm",
    name: "BunnyToolBrainStorm",
    shortName: "BrainStorm",
    description:
      "Generate theme clusters, ideas with rationale, wildcards, and concrete next experiments.",
    category: "planning",
    route: "/modules/bunny-tools/brainstorm",
    icon: Lightbulb,
    accent: "from-yellow-400 to-amber-300",
    mode: "structured",
    supportsAgent: true,
    supportsSkills: true,
    supportsVariables: true,
    savedContentType: "markdown",
  },
  {
    id: "roadmap",
    name: "BunnyToolRoadMap",
    shortName: "RoadMap",
    description:
      "Build a phased learning or career roadmap with skills, goals, milestones, action items, and practice projects.",
    category: "planning",
    route: "/modules/bunny-tools/roadmap",
    icon: Map,
    accent: "from-amber-400 to-yellow-300",
    mode: "structured",
    supportsAgent: true,
    supportsSkills: true,
    supportsVariables: true,
    savedContentType: "markdown",
  },
  {
    id: "music-poem",
    name: "BunnyToolMusicPoem",
    shortName: "Music & Poem",
    description:
      "Write or refine lyrics and poems with structured sections, stanza flow, and change notes.",
    category: "creative",
    route: "/modules/bunny-tools/music-poem",
    icon: Music,
    accent: "from-fuchsia-400 to-amber-300",
    mode: "text",
    supportsAgent: true,
    supportsSkills: true,
    supportsVariables: true,
    savedContentType: "markdown",
  },
  {
    id: "mental-model",
    name: "BunnyToolMentalModel",
    shortName: "Mental Model",
    description:
      "Stress-test a decision with a weighted matrix you can re-rank, base rates, pre-mortem, biases, a recommendation with kill criteria, red-team chat, and a decision journal.",
    category: "analysis",
    route: "/modules/bunny-tools/mental-model",
    icon: Brain,
    accent: "from-amber-400 to-rose-300",
    mode: "structured",
    supportsAgent: true,
    supportsSkills: true,
    supportsVariables: true,
    savedContentType: "markdown",
  },
  {
    id: "doctor",
    name: "BunnyToolDoctor",
    shortName: "Doctor",
    description:
      "Patient charts, an EMR-style record timeline, and AI-assisted consultation notes with searchable findings — not a diagnosis.",
    category: "personal",
    route: "/modules/bunny-tools/doctor",
    icon: Stethoscope,
    accent: "from-emerald-400 to-amber-300",
    mode: "structured",
    supportsAgent: true,
    supportsSkills: true,
    supportsVariables: true,
    savedContentType: "markdown",
  },
  {
    id: "gamer",
    name: "BunnyToolGamer",
    shortName: "Gamer",
    description:
      "Design a game concept with a core loop, mechanics, progression stages, content plan, MVP, and risks.",
    category: "planning",
    route: "/modules/bunny-tools/gamer",
    icon: Gamepad2,
    accent: "from-violet-400 to-amber-300",
    mode: "structured",
    supportsAgent: true,
    supportsSkills: true,
    supportsVariables: true,
    savedContentType: "markdown",
  },
];

/** Look up a tool's metadata by id ("email", "diagram", ...). */
export function btGetTool(id: string): BTToolMeta | undefined {
  return BT_TOOLS.find((tool) => tool.id === id);
}

/** Group the registry by category for catalog/sidebar rendering. */
export function btGroupToolsByCategory(): Record<string, BTToolMeta[]> {
  return BT_TOOLS.reduce<Record<string, BTToolMeta[]>>((acc, tool) => {
    (acc[tool.category] ??= []).push(tool);
    return acc;
  }, {});
}

export const BT_TOOL_CATEGORY_LABELS: Record<BTToolMeta["category"], string> = {
  writing: "Writing",
  analysis: "Analysis",
  engineering: "Engineering",
  planning: "Planning",
  creative: "Creative",
  personal: "Personal",
};

export const BT_TOOL_CATEGORY_ORDER: BTToolMeta["category"][] = [
  "writing",
  "analysis",
  "engineering",
  "planning",
  "creative",
  "personal",
];
