// BTConversationBuilder.Prompt.ts — types + prompt for Conversation Builder.

export interface BTConversationBuilderInput {
  people: number;
  topic: string;
  tone: string;
  lengthPreset: "short" | "medium" | "long" | "custom";
  turns: number;
  context: string;
}

export interface BTConversationParticipant {
  name: string;
  role?: string;
  description?: string;
}

export interface BTConversationMessage {
  speaker: string;
  text: string;
  intent?: string;
}

export interface BTConversationBuilderOutput {
  participants: BTConversationParticipant[];
  messages: BTConversationMessage[];
  summary: string;
  keyMoments: string[];
}

export const BT_CONVERSATION_BUILDER_SYSTEM = `You write natural, distinct conversations. Give each participant a recognizable voice and purpose. Messages should advance the topic, respond to each other, and avoid repetition. Each message must use a speaker name from the participants list. Keep the requested tone and approximate length.`;

export const BT_CONVERSATION_BUILDER_TEMPLATE = `Write a conversation.

Topic: {{topic}}
Participants: {{people}}
Tone: {{tone}}
Length preset: {{lengthPreset}} (about {{turns}} messages total)
Setting / context: {{context}}

Return participants (name, optional role/description), messages (speaker, text, optional intent), a short summary, and key moments.`;
