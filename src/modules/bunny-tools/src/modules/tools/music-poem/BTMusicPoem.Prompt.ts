// BTMusicPoem.Prompt.ts — types + prompt + length mapping for Music & Poem.

export type BTMusicPoemLengthPreset = "small" | "medium" | "long" | "custom";

export interface BTMusicPoemInput {
  mode: string;
  kind: string;
  style: string;
  theme: string;
  existing: string;
  constraints: string;
  lengthPreset: BTMusicPoemLengthPreset;
  wordTarget: number;
  sentencesPerSection: number;
  sectionCount: number;
}

export interface BTMusicPoemSection {
  label: string;
  content: string;
}

export interface BTMusicPoemOutput {
  title: string;
  sections: BTMusicPoemSection[];
  changeNotes: string;
}

export interface BTMusicLengthTargets {
  words: number;
  sentencesPerSection: number;
  sectionCount: number;
}

export const BT_MUSIC_LENGTH_PRESETS: Record<
  Exclude<BTMusicPoemLengthPreset, "custom">,
  BTMusicLengthTargets
> = {
  small: { words: 90, sentencesPerSection: 3, sectionCount: 3 },
  medium: { words: 200, sentencesPerSection: 5, sectionCount: 4 },
  long: { words: 475, sentencesPerSection: 7, sectionCount: 6 },
};

/** Resolve the effective numeric length targets for a run. */
export function btMusicLengthTargets(
  input: Pick<
    BTMusicPoemInput,
    "lengthPreset" | "wordTarget" | "sentencesPerSection" | "sectionCount"
  >,
): BTMusicLengthTargets {
  if (input.lengthPreset === "custom") {
    return {
      words: input.wordTarget,
      sentencesPerSection: input.sentencesPerSection,
      sectionCount: input.sectionCount,
    };
  }
  return BT_MUSIC_LENGTH_PRESETS[input.lengthPreset];
}

/** Render a human-readable length constraint block for the prompt. */
export function btMusicLengthBlock(targets: BTMusicLengthTargets): string {
  return `## Length Target\n- Total length: about ${targets.words} words\n- Sentences per section: about ${targets.sentencesPerSection}\n- Number of sections/stanzas: ${targets.sectionCount}`;
}

export const BT_MUSIC_POEM_SYSTEM = `You are a lyricist and poet. Write with concrete imagery, natural rhythm, and emotional precision. Avoid clichés and filler lines. When refining existing text, preserve what works and explain the changes. No audio or singing instructions are required.`;

export const BT_MUSIC_POEM_TEMPLATE = `Task: {{mode}} a {{kind}}.

Style: {{style}}
Theme: {{theme}}
Constraints: {{constraints}}

Return a title, the work split into labelled sections (verse/chorus/bridge for lyrics; stanzas for poetry), and change notes. In refine mode, keep the strongest existing lines and improve the rest.`;
