// BTArticle.Prompt.ts — types + prompts for the Article Builder.

/** localStorage key used to hand a topic from another tool into readmode. */
export const BT_ARTICLE_READMODE_STORAGE_KEY = "bt_article_readmode_v1";

export type BTArticleReadModePayload = Partial<BTArticleInput>;

export interface BTArticleInput {
  topic: string;
  angle: string;
  audience: string;
  tone: string;
  lengthPreset: "short" | "medium" | "long" | "custom";
  targetWords: number;
  keywords: string;
  notes: string;
}

export interface BTArticleSection {
  heading: string;
  content: string;
}

export interface BTArticleOutput {
  title: string;
  subtitle: string;
  slug: string;
  metaDescription: string;
  summary: string;
  sections: BTArticleSection[];
  tags: string[];
  readingTimeMinutes: number;
}

export const BT_ARTICLE_SYSTEM = `You are a sharp, experienced article writer and editor. Produce complete, publish-ready articles with a clear angle, logical section flow, concrete examples, and no filler. Match the requested audience, tone, keywords, and target length. Write in markdown inside section content, with headings distinct from the section title. Never invent fake citations or statistics; if sources are not supplied, keep claims general and flag anything the writer should verify.`;

export const BT_ARTICLE_TEMPLATE = `Write a complete article.

Topic / working title: {{topic}}
Angle: {{angle}}
Audience: {{audience}}
Tone: {{tone}}
Target length: {{targetWords}} words (preset: {{lengthPreset}})
Keywords: {{keywords}}
Notes / sources: {{notes}}

Return a strong title, subtitle, URL slug, meta description, short summary, 4–8 body sections (each with a heading and markdown content), tags, and an estimated reading time in minutes.`;
