// What the assistant's panel and its endpoint agree on. The checks live in
// chat-request.ts, because only the server needs them.

export const MAX_QUESTION = 600;
export const MAX_TURNS = 12;

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** One JSON object per line. */
export type ChatEvent = { text: string } | { done: true } | { error: string };

export type ChatMode = "ai" | "local";
