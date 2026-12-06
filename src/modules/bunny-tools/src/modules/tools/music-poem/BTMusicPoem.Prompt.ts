// BTMusicPoem.Prompt.ts — types + prompt for Music & Poem.

export interface BTMusicPoemInput {
  mode: string;
  kind: string;
  style: string;
  theme: string;
  existing: string;
  constraints: string;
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

export const BT_MUSIC_POEM_SYSTEM = `You are a lyricist and poet. Write with concrete imagery, natural rhythm, and emotional precision. Avoid clichés and filler lines. When refining existing text, preserve what works and explain the changes. No audio or singing instructions are required.`;

export const BT_MUSIC_POEM_TEMPLATE = `Task: {{mode}} a {{kind}}.

Style: {{style}}
Theme: {{theme}}
Constraints: {{constraints}}

Return a title, the work split into labelled sections (verse/chorus/bridge for lyrics; stanzas for poetry), and change notes. In refine mode, keep the strongest existing lines and improve the rest.`;
