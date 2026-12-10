// route.ts — Bunny Tools OCR / structured extraction from images.
//
// Text-only extraction uses the Helix server action; this route handles image
// input with the AI SDK's structured generation. PDFs are rejected in v1.

import { generateObject } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { z } from "zod";
import { HELIX_AI_PROVIDERS, resolveTemperature } from "@/src/modules/helix";
import {
  BT_API_TOKEN_ENV,
  BT_API_TOKEN_HEADER,
} from "@/src/modules/bunny-tools/src/BTSecurity";

const ocrSchema = z.object({
  columns: z.array(z.string()),
  rows: z.array(z.array(z.string())),
  notes: z.string(),
});

interface BTOcrRequest {
  images?: string[];
  text?: string;
  targetFields?: string;
  provider?: string;
  model?: string;
}

function assertFrontendOnly(req: Request): Response | null {
  const expected = process.env[BT_API_TOKEN_ENV];
  if (!expected) return null;
  const supplied = req.headers.get(BT_API_TOKEN_HEADER);
  if (!supplied || supplied !== expected) {
    return new Response(
      JSON.stringify({ error: "Forbidden: missing or invalid frontend token." }),
      { status: 403, headers: { "Content-Type": "application/json" } },
    );
  }
  return null;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function POST(req: Request) {
  const denied = assertFrontendOnly(req);
  if (denied) return denied;

  try {
    const body = (await req.json()) as BTOcrRequest;
    const images = (body.images ?? []).filter(
      (image) => typeof image === "string" && image.startsWith("data:image/"),
    );
    const text = (body.text ?? "").trim();

    if (images.length === 0 && !text) {
      return json({ error: "Provide at least one image or text." }, 400);
    }
    if (images.length > 5) {
      return json({ error: "At most 5 images per run." }, 400);
    }

    const providerKey = body.provider ?? "default";
    const config = HELIX_AI_PROVIDERS.find((item) => item.provider === providerKey);
    if (!config) {
      return json({ error: `Unknown provider "${providerKey}".` }, 400);
    }
    if (!config.apiKey || config.apiKey === "[ENCRYPTION_KEY]") {
      return json(
        { error: `Provider "${providerKey}" is not configured on the server.` },
        400,
      );
    }

    const provider = createOpenAICompatible({
      name: providerKey,
      apiKey: config.apiKey,
      baseURL: config.endpoint ?? "https://api.openai.com/v1",
    });

    const instructions = `You are a meticulous data extraction engine. Extract structured records from the supplied images and text. ${
      body.targetFields?.trim()
        ? `Use these target fields when possible: ${body.targetFields}.`
        : "Choose sensible columns from the content."
    } Preserve values exactly. Do not invent records. Put uncertainties in notes.`;

    const userText = text
      ? `Extract records from the text and images.\n\nText:\n${text}`
      : "Extract records from the images.";

    const { object } = await generateObject({
      model: provider(body.model || config.model),
      schema: ocrSchema,
      system: instructions,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: userText },
            ...images.map((image) => ({ type: "image" as const, image })),
          ],
        },
      ],
      temperature: resolveTemperature(providerKey, 0.2),
      maxRetries: 1,
    });

    return json(object);
  } catch (error) {
    console.error("[BT OCR Extract] Error:", error);
    return json(
      {
        error:
          error instanceof Error ? error.message : "Structured extraction failed.",
      },
      500,
    );
  }
}
