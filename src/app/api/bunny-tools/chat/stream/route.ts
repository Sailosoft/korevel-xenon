// route.ts — Bunny Tools Architecture refinement chat (streaming).
//
// Mirrors the Bunny Studio chat route: same-origin protection happens in
// src/proxy.ts, and this handler re-validates the frontend token before
// streaming. Upstream errors during the first streamed parts are returned as a
// non-200 JSON response so the client can show a real error instead of a
// silently truncated stream.

import { streamText, type ModelMessage } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import {
  HELIX_AI_PROVIDERS,
  resolveTemperature,
} from "@/src/modules/helix";
import {
  BT_API_TOKEN_ENV,
  BT_API_TOKEN_HEADER,
} from "@/src/modules/bunny-tools/src/BTSecurity";

interface BTChatWireMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface BTChatStreamRequest {
  messages?: BTChatWireMessage[];
  provider?: string;
  model?: string;
  temperature?: number;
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

function resolveProvider(provider?: string): { baseURL?: string; envKey?: string } {
  const config = HELIX_AI_PROVIDERS.find((item) => item.provider === (provider ?? "default"));
  if (!config) return {};
  return { baseURL: config.endpoint, envKey: config.apiKey };
}

export async function POST(req: Request) {
  const denied = assertFrontendOnly(req);
  if (denied) return denied;

  try {
    const body = (await req.json()) as BTChatStreamRequest;
    const messages = body.messages ?? [];
    if (messages.length === 0) {
      return new Response(JSON.stringify({ error: "No messages provided." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { baseURL, envKey } = resolveProvider(body.provider);
    const provider = createOpenAICompatible({
      name: body.provider ?? "default",
      apiKey: envKey || "not-needed",
      baseURL: baseURL ?? "https://api.openai.com/v1",
    });

    const systemMessages = messages.filter((message) => message.role === "system");
    const chatMessages = messages.filter((message) => message.role !== "system");
    const model = body.model || "gemma4:31b-cloud";

    const result = streamText({
      model: provider(model),
      messages: chatMessages.map((message): ModelMessage =>
        message.role === "assistant"
          ? { role: "assistant", content: message.content }
          : { role: "user", content: message.content },
      ),
      instructions:
        systemMessages.length > 0
          ? systemMessages.map((message) => message.content).join("\n\n")
          : undefined,
      temperature: resolveTemperature(body.provider, body.temperature),
    });

    const iterator = result.stream[Symbol.asyncIterator]();
    type StreamPart = { type: string; text?: string; error?: unknown };
    const buffered: StreamPart[] = [];
    let firstError: unknown;

    try {
      while (true) {
        const { done, value } = await iterator.next();
        if (done) break;
        const part = value as StreamPart;
        if (part.type === "error") {
          firstError = part.error;
          break;
        }
        buffered.push(part);
        if (part.type === "text-delta") break;
      }
    } catch (streamError) {
      firstError = streamError;
    }

    if (firstError !== undefined) {
      console.error("[BT Chat Stream] Upstream error:", firstError);
      const upstreamStatus = (firstError as { statusCode?: number })?.statusCode;
      const status =
        typeof upstreamStatus === "number" && upstreamStatus >= 400 && upstreamStatus < 600
          ? upstreamStatus
          : 500;
      return new Response(
        JSON.stringify({
          error:
            firstError instanceof Error ? firstError.message : "Streaming failed.",
        }),
        { status, headers: { "Content-Type": "application/json" } },
      );
    }

    const encoder = new TextEncoder();
    const streamBody = new ReadableStream({
      async start(controller) {
        try {
          for (const part of buffered) {
            if (part.type === "text-delta" && part.text !== undefined) {
              controller.enqueue(encoder.encode(part.text));
            }
          }
          while (true) {
            const { done, value } = await iterator.next();
            if (done) break;
            const part = value as StreamPart;
            if (part.type === "error") throw part.error;
            if (part.type === "text-delta" && part.text !== undefined) {
              controller.enqueue(encoder.encode(part.text));
            }
          }
          controller.close();
        } catch (streamError) {
          console.error("[BT Chat Stream] Mid-stream error:", streamError);
          controller.error(streamError);
        }
      },
    });

    return new Response(streamBody, {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error) {
    console.error("[BT Chat Stream] Error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Streaming failed.",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
