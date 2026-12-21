// BTShell.config.ts — configuration types + honey/amber theme for the BTShell.
//
// BTShell is a single shell component owned by bunny-tools. It intentionally
// does not import BSStudioShell (Bunny Studio) or BDShell (Bunny Developer);
// those live in other feature modules and would create cross-module coupling.

import type { LucideIcon } from "lucide-react";
import {
  BookMarked,
  BookOpen,
  Braces,
  Brain,
  Briefcase,
  Building2,
  ClipboardCheck,
  ClipboardList,
  Code2,
  Database,
  FileText,
  Gamepad2,
  Globe,
  Layers,
  LayoutGrid,
  Lightbulb,
  ListChecks,
  Mail,
  Map,
  MessagesSquare,
  Music,
  Network,
  ScanText,
  Settings2,
  Sparkles,
  Stethoscope,
  Users,
  Variable,
  Volume2,
  Wand2,
} from "lucide-react";

export interface BTShellTheme {
  bgWindow: string;
  bgSidebar: string;
  border: string;
  textPrimary: string;
  textMuted: string;
  gradient: string;
  shadow: string;
  btnPrimary: string;
  btnSecondary: string;
  navActive: string;
  navHover: string;
  avatarBg: string;
  avatarText: string;
  headerSurface: string;
  headerText: string;
  headerMuted: string;
  headerBtn: string;
}

/** Honey/amber + charcoal theme — distinct from Studio (red) and Dev (blue). */
export const BT_SHELL_THEME: BTShellTheme = {
  bgWindow: "bg-[#fbf7ef]",
  bgSidebar: "bt-shell-sidebar",
  border: "border-amber-900/10",
  textPrimary: "text-[#2a2118]",
  textMuted: "text-[#8a7960]",
  gradient: "from-amber-100 to-[#fbf7ef]",
  shadow: "shadow-amber-900/20",
  btnPrimary:
    "bg-amber-500 text-[#2a2118] border border-amber-600/30 hover:bg-amber-400 transition-colors",
  btnSecondary:
    "bg-amber-500/10 text-[#5a4630] hover:bg-amber-500/20 transition-colors",
  navActive: "bg-amber-500/20 text-[#2a2118] font-semibold ring-1 ring-amber-500/30",
  navHover: "text-[#7a6547] hover:bg-amber-500/10 hover:text-[#2a2118] transition-colors",
  avatarBg: "bg-amber-500/20",
  avatarText: "text-[#2a2118]",
  headerSurface: "bt-shell-header",
  headerText: "text-[#2a2118]",
  headerMuted: "text-[#7a6547]",
  headerBtn: "bg-amber-500/15 text-[#2a2118] hover:bg-amber-500/25 transition-colors",
};

export interface BTNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  section?: string;
  badge?: string | number;
  /** When true, nested paths do not activate the item unless listed below. */
  exact?: boolean;
  /** Extra path prefixes that should activate this item. */
  activePrefixes?: string[];
}

export interface BTNavSection {
  id: string;
  label: string;
  /** Sections may be collapsed by the user; state persists in localStorage. */
  collapsible?: boolean;
  items: BTNavItem[];
}

export interface BTShellProfile {
  initials: string;
  name: string;
  subtitle: string;
}

export interface BTShellConfig {
  title: string;
  brand: string;
  theme?: Partial<BTShellTheme>;
  sections: BTNavSection[];
  profile?: BTShellProfile;
  /** localStorage key used to remember collapsed sidebar sections. */
  storageKey?: string;
}

/** Grouped sidebar navigation. Mirrors the sections in the implementation plan. */
export const BT_NAV_SECTIONS: BTNavSection[] = [
  {
    id: "catalog",
    label: "Catalog",
    items: [
      { href: "/modules/bunny-tools", label: "All Tools", icon: LayoutGrid },
      { href: "/modules/bunny-tools/library", label: "Saved Outputs", icon: BookMarked },
    ],
  },
  {
    id: "writing",
    label: "Writing",
    collapsible: true,
    items: [
      { href: "/modules/bunny-tools/email", label: "Email", icon: Mail },
      { href: "/modules/bunny-tools/article", label: "Article", icon: FileText },
      { href: "/modules/bunny-tools/music-poem", label: "Music & Poem", icon: Music },
    ],
  },
  {
    id: "analysis",
    label: "Analysis",
    collapsible: true,
    items: [
      { href: "/modules/bunny-tools/job-posting", label: "Job Posting", icon: Briefcase },
      { href: "/modules/bunny-tools/ocr", label: "OCR", icon: ScanText },
      { href: "/modules/bunny-tools/extractor", label: "Extractor", icon: Layers },
      { href: "/modules/bunny-tools/meeting-notes", label: "Meeting Notes", icon: ClipboardCheck },
      { href: "/modules/bunny-tools/mental-model", label: "Mental Model", icon: Brain },
    ],
  },
  {
    id: "engineering",
    label: "Engineering",
    collapsible: true,
    items: [
      { href: "/modules/bunny-tools/diagram", label: "Diagram", icon: Network },
      { href: "/modules/bunny-tools/architecture", label: "Architecture", icon: Building2 },
      { href: "/modules/bunny-tools/mock-data", label: "Mock Data", icon: Database },
      { href: "/modules/bunny-tools/prompt-refiner", label: "Prompt Refiner", icon: Wand2 },
      { href: "/modules/bunny-tools/app-editor", label: "App Editor", icon: Code2 },
      { href: "/modules/bunny-tools/regex-generator", label: "Regex Generator", icon: Braces },
    ],
  },
  {
    id: "planning",
    label: "Planning",
    collapsible: true,
    items: [
      { href: "/modules/bunny-tools/brainstorm", label: "BrainStorm", icon: Lightbulb },
      { href: "/modules/bunny-tools/roadmap", label: "RoadMap", icon: Map },
      {
        href: "/modules/bunny-tools/roadmap-content",
        label: "RoadMapContent",
        icon: BookOpen,
      },
      { href: "/modules/bunny-tools/task-builder", label: "Task Builder", icon: ListChecks },
      { href: "/modules/bunny-tools/gamer", label: "Gamer", icon: Gamepad2 },
    ],
  },
  {
    id: "creative",
    label: "Creative",
    collapsible: true,
    items: [
      { href: "/modules/bunny-tools/world-builder", label: "WorldBuilder", icon: Globe },
      { href: "/modules/bunny-tools/conversation-builder", label: "Conversation Builder", icon: MessagesSquare },
    ],
  },
  {
    id: "personal",
    label: "Health",
    collapsible: true,
    items: [
      {
        href: "/modules/bunny-tools/doctor",
        label: "Patients",
        icon: Stethoscope,
        exact: true,
        activePrefixes: ["/modules/bunny-tools/doctor/patients"],
      },
      {
        href: "/modules/bunny-tools/doctor/consultations",
        label: "Consultations",
        icon: ClipboardList,
      },
    ],
  },
  {
    id: "configure",
    label: "Configure",
    collapsible: true,
    items: [
      { href: "/modules/bunny-tools/ai-settings", label: "AI Settings", icon: Settings2 },
      { href: "/modules/bunny-tools/voice", label: "Voice", icon: Volume2 },
      { href: "/modules/bunny-tools/agents", label: "Agents", icon: Users },
      { href: "/modules/bunny-tools/skills", label: "Skills", icon: Sparkles },
      { href: "/modules/bunny-tools/variables", label: "Variables", icon: Variable },
    ],
  },
];

export const BT_SHELL_CONFIG: BTShellConfig = {
  title: "Bunny Tools",
  brand: "Bunny Tools",
  theme: BT_SHELL_THEME,
  sections: BT_NAV_SECTIONS,
  profile: {
    initials: "BT",
    name: "Bunny Tools",
    subtitle: "AI generation workspace",
  },
  storageKey: "bt-shell-collapsed-sections",
};
