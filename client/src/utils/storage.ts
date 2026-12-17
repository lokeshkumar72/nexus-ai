import type { Conversation } from "../types/chat";

const STORAGE_KEY = "nexus-ai-conversations";

export function loadConversations(): Conversation[] {
  try {
    const storedData = localStorage.getItem(STORAGE_KEY);

    if (!storedData) {
      return [];
    }

    const parsedData: unknown = JSON.parse(storedData);

    if (!Array.isArray(parsedData)) {
      return [];
    }

    return parsedData as Conversation[];
  } catch (error) {
    console.error("Failed to load conversations:", error);
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
  } catch (error) {
    console.error("Failed to save conversations:", error);
  }
}

const ACTIVE_CHAT_KEY = "nexus-ai-active-chat";

export function loadActiveChatId(): string {
  return localStorage.getItem(ACTIVE_CHAT_KEY) ?? "";
}

export function saveActiveChatId(id: string): void {
  localStorage.setItem(ACTIVE_CHAT_KEY, id);
}
