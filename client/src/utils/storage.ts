import type { Conversation, ConversationFolder, ConversationTag } from "../types/chat";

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


const FOLDERS_STORAGE_KEY = "nexus-ai-folders";

export function loadFolders(): ConversationFolder[] {
  try {
    const storedData = localStorage.getItem(FOLDERS_STORAGE_KEY);

    if (!storedData) return [];

    const parsedData: unknown = JSON.parse(storedData);

    return Array.isArray(parsedData) ? parsedData as ConversationFolder[] : [];
  } catch (error) {
    console.error("Failed to load folders:", error);
    return [];
  }
}

export function saveFolders(folders: ConversationFolder[]): void {
  try {
    localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(folders));
  } catch (error) {
    console.error("Failed to save folders:", error);
  }
}

const TAGS_STORAGE_KEY = "nexus-ai-tags";

export function loadTags(): ConversationTag[] {
  try {
    const storedData = localStorage.getItem(TAGS_STORAGE_KEY);

    if (!storedData) return [];

    const parsedData: unknown = JSON.parse(storedData);

    return Array.isArray(parsedData) ? parsedData as ConversationTag[] : [];
  } catch (error) {
    console.error("Failed to load tags:", error);
    return [];
  }
}

export function saveTags(tags: ConversationTag[]): void {
  try {
    localStorage.setItem(TAGS_STORAGE_KEY, JSON.stringify(tags));
  } catch (error) {
    console.error("Failed to save tags:", error);
  }
}
