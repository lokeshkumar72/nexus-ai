import type {
  Conversation,
  ConversationFolder,
  ConversationTag,
} from "../types/chat";

const getStorageKey = (key: string, userId: string) =>
  `${key}:${userId}`;

function loadArray<T>(key: string, userId: string): T[] {
  try {
    const storedData = localStorage.getItem(getStorageKey(key, userId));

    if (!storedData) return [];

    const parsedData: unknown = JSON.parse(storedData);

    return Array.isArray(parsedData) ? (parsedData as T[]) : [];
  } catch (error) {
    console.error(`Failed to load ${key}:`, error);
    return [];
  }
}

function saveArray<T>(key: string, userId: string, data: T[]): void {
  try {
    localStorage.setItem(
      getStorageKey(key, userId),
      JSON.stringify(data)
    );
  } catch (error) {
    console.error(`Failed to save ${key}:`, error);
  }
}

export function loadConversations(userId: string): Conversation[] {
  return loadArray<Conversation>("nexus-ai-conversations", userId);
}

export function saveConversations(
  userId: string,
  conversations: Conversation[]
): void {
  saveArray("nexus-ai-conversations", userId, conversations);
}

export function loadActiveChatId(userId: string): string {
  return localStorage.getItem(
    getStorageKey("nexus-ai-active-chat", userId)
  ) ?? "";
}

export function saveActiveChatId(userId: string, id: string): void {
  localStorage.setItem(getStorageKey("nexus-ai-active-chat", userId), id);
}

export function loadFolders(userId: string): ConversationFolder[] {
  return loadArray<ConversationFolder>("nexus-ai-folders", userId);
}

export function saveFolders(
  userId: string,
  folders: ConversationFolder[]
): void {
  saveArray("nexus-ai-folders", userId, folders);
}

export function loadTags(userId: string): ConversationTag[] {
  return loadArray<ConversationTag>("nexus-ai-tags", userId);
}

export function saveTags(
  userId: string,
  tags: ConversationTag[]
): void {
  saveArray("nexus-ai-tags", userId, tags);
}
