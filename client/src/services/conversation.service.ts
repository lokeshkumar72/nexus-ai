import type {
  Conversation,
  ConversationFolder,
  ConversationTag,
} from "../types/chat";

export interface ConversationData {
  conversations: Conversation[];
  folders: ConversationFolder[];
  tags: ConversationTag[];
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api";

export async function getConversationData(): Promise<ConversationData> {
  const response = await fetch(`${API_URL}/conversations`);

  const result: ApiResponse<ConversationData> = await response.json();

  if (!response.ok || !result.success || !result.data) {
    throw new Error(result.message || "Failed to load conversation history.");
  }

  return result.data;
}

export async function syncConversationData(
  data: ConversationData
): Promise<void> {
  const response = await fetch(`${API_URL}/conversations`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result: ApiResponse<null> = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Failed to save conversation history.");
  }
}
