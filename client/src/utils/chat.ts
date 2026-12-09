import type { Conversation } from "../types/chat";

export function createConversation(): Conversation {
  const now = Date.now();

  return {
    id: crypto.randomUUID(),
    title: "New Chat",
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

export function generateChatTitle(message: string): string {
  const cleanedMessage = message.trim().replace(/\s+/g, " ");

  if (!cleanedMessage) {
    return "New Chat";
  }

  return cleanedMessage.length > 35
    ? `${cleanedMessage.slice(0, 35)}...`
    : cleanedMessage;
}
