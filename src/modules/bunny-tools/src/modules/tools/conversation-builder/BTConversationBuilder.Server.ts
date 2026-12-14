"use server";

import { btGenerateStructured } from "../../generation/BTGeneration.Server";
import type { HelixAISchemaOptions } from "@/src/modules/helix/src/HelixAISchemaTypes";
import type { BTRunContext } from "../../../types/BTTypes";
import { btBuildPrompt, btNormalizeToolError } from "../BTShared.Server";
import {
  BT_CONVERSATION_BUILDER_SYSTEM,
  BT_CONVERSATION_BUILDER_TEMPLATE,
  type BTConversationBuilderInput,
  type BTConversationBuilderOutput,
} from "./BTConversationBuilder.Prompt";
import { BT_LIMITS, btClamp } from "../../../btFunctions";

const CONVERSATION_SCHEMA: HelixAISchemaOptions = {
  name: "bt_conversation_builder",
  description: "A multi-person conversation with participants, messages, and summary.",
  properties: {
    participants: {
      type: "array",
      description: "People in the conversation.",
      items: {
        type: "object",
        description: "One participant.",
        properties: {
          name: { type: "string", description: "Display name." },
          role: { type: "string", description: "Optional role." },
          description: { type: "string", description: "Optional short description." },
        },
      },
    },
    messages: {
      type: "array",
      description: "Conversation messages in order.",
      items: {
        type: "object",
        description: "One message.",
        properties: {
          speaker: { type: "string", description: "Participant name." },
          text: { type: "string", description: "Message text." },
          intent: { type: "string", description: "Optional intent of the message." },
        },
      },
    },
    summary: { type: "string", description: "Short summary of the conversation." },
    keyMoments: {
      type: "array",
      description: "Notable moments or turning points.",
      items: { type: "string", description: "A key moment." },
    },
  },
};

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function btRunConversationBuilder(
  input: BTConversationBuilderInput,
  context?: BTRunContext,
): Promise<BTConversationBuilderOutput> {
  if (!input.topic.trim()) throw new Error("A topic is required.");
  const people = btClamp(Math.round(input.people || 2), 2, 8);
  const turns = btClamp(Math.round(input.turns || 10), 3, BT_LIMITS.conversationTurns);

  try {
    const { system, user } = btBuildPrompt({
      baseSystem: BT_CONVERSATION_BUILDER_SYSTEM,
      template: BT_CONVERSATION_BUILDER_TEMPLATE,
      input: {
        topic: input.topic,
        people,
        tone: input.tone,
        lengthPreset: input.lengthPreset,
        turns,
        context: input.context,
      },
      context,
      extraBlock: `Generate exactly ${people} participant(s) and about ${turns} messages (bounded by ${BT_LIMITS.conversationTurns}).`,
    });

    const result = await btGenerateStructured({
      system,
      user,
      schema: CONVERSATION_SCHEMA,
      aiConfig: context?.aiConfig,
      temperature: context?.aiConfig?.temperature,
      maxToken: Math.min(8000, 2500 + turns * 120),
    });

    const participants = Array.isArray(result.participants)
      ? (result.participants as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            name: toText(item.name) || "Speaker",
            role: toText(item.role) || undefined,
            description: toText(item.description) || undefined,
          }))
          .slice(0, 8)
      : [];

    const messages = Array.isArray(result.messages)
      ? (result.messages as Array<Record<string, unknown>>)
          .filter((item) => item && typeof item === "object")
          .map((item) => ({
            speaker: toText(item.speaker) || participants[0]?.name || "Speaker",
            text: toText(item.text),
            intent: toText(item.intent) || undefined,
          }))
          .filter((item) => item.text.length > 0)
          .slice(0, BT_LIMITS.conversationTurns)
      : [];

    return {
      participants,
      messages,
      summary: toText(result.summary),
      keyMoments: Array.isArray(result.keyMoments)
        ? result.keyMoments
            .filter((item): item is string => typeof item === "string")
            .map((item) => item.trim())
            .filter((item) => item.length > 0)
            .slice(0, 12)
        : [],
    };
  } catch (error) {
    throw btNormalizeToolError("conversation-builder", error);
  }
}
