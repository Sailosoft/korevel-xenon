"use server";

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_ARTICLE_SYSTEM,
  BT_ARTICLE_TEMPLATE,
  type BTArticleInput,
  type BTArticleOutput,
} from "./BTArticle.Prompt";
import { BT_LIMITS, btClamp } from "../../../btFunctions";

const ARTICLE_SCHEMA: HelixAISchemaOptions = {
  name: "bt_article",
  description: "A complete publish-ready article with sections and metadata.",
  properties: {
    title: { type: "string", description: "Article title." },
    subtitle: { type: "string", description: "Optional subtitle or deck." },
    slug: { type: "string", description: "URL-friendly slug." },
    metaDescription: { type: "string", description: "SEO meta description." },
    summary: { type: "string", description: "Short article summary." },
    sections: {
      type: "array",
      description: "Article body sections in order.",
      items: {
        type: "object",
        description: "One article section.",
        properties: {
          heading: { type: "string", description: "Section heading." },
          content: { type: "string", description: "Section body in markdown." },
        },
      },
    },
    tags: {
      type: "array",
      description: "Article tags.",
      items: { type: "string", description: "A tag." },
    },
    readingTimeMinutes: {
      type: "number",
      description: "Estimated reading time in minutes.",
    },
  },
};

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function btRunArticle(
  input: BTArticleInput,
  context?: BTRunContext,
): Promise<BTArticleOutput> {
  if (!input.topic.trim()) throw new Error("A topic or working title is required.");
  const targetWords = btClamp(
    input.targetWords || 900,
    200,
    BT_LIMITS.articleWords,
  );

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_ARTICLE_SYSTEM,
      template: BT_ARTICLE_TEMPLATE,
      input: {
        topic: input.topic,
        angle: input.angle,
        audience: input.audience,
        tone: input.tone,
        targetWords,
        lengthPreset: input.lengthPreset,
        keywords: input.keywords,
        notes: input.notes,
      },
      context,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: ARTICLE_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: 8000,
    });

    const sections = Array.isArray(result.sections)
      ? (result.sections as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            heading: toText(item.heading) || "Section",
            content: toText(item.content),
          }))
          .filter((item) => item.content.length > 0)
          .slice(0, 14)
      : [];

    const title = toText(result.title) || input.topic.trim();
    const wordCount = sections.reduce(
      (sum, section) => sum + section.content.split(/\s+/).filter(Boolean).length,
      0,
    );

    return {
      title,
      subtitle: toText(result.subtitle),
      slug: slugify(toText(result.slug) || title),
      metaDescription: toText(result.metaDescription),
      summary: toText(result.summary),
      sections,
      tags: toArray(result.tags)
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0)
        .slice(0, 12),
      readingTimeMinutes: Math.max(
        1,
        Math.round(
          typeof result.readingTimeMinutes === "number" && result.readingTimeMinutes > 0
            ? result.readingTimeMinutes
            : wordCount / 220,
        ),
      ),
    };
  } catch (error) {
    throw btNormalizeToolError("article", error);
  }
}
