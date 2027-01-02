import { getAccessToken } from "../utils/token";

export interface ChatApiResponse {
  success: boolean;
  message: string;
  data: {
    role: "assistant";
    content: string;
  };
}

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api";

function getAuthHeaders(): HeadersInit {
  const token = getAccessToken();

  if (!token) {
    throw new Error("Authentication required. Please log in again.");
  }

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export type ChatHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AIProvider = "gemini" | "openai";

export async function sendChatMessage(
  message: string,
  history: ChatHistoryMessage[] = [],
  provider: AIProvider = "gemini",
): Promise<string> {
  const response = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ message, history, provider }),
  });

  const result: ChatApiResponse = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Failed to get AI response.");
  }

  return result.data.content;
}

export async function streamChatMessage(
  message: string,
  history: ChatHistoryMessage[],
  onChunk: (chunk: string) => void,
  provider: AIProvider = "gemini",
): Promise<void> {
  const response = await fetch(`${API_URL}/chat/stream`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ message, history, provider }),
  });

  if (!response.ok || !response.body) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.message || "Failed to start AI response stream.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split("\n\n");
      buffer = events.pop() || "";

      for (const event of events) {
        const dataLine = event
          .split("\n")
          .find((line) => line.startsWith("data: "));

        if (!dataLine) {
          const errorLine = event
            .split("\n")
            .find((line) => line.startsWith("event: error"));

          if (errorLine) {
            throw new Error("AI response streaming failed.");
          }

          continue;
        }

        const data = dataLine.slice(6);

        if (data === "[DONE]") {
          return;
        }

        const parsed: { text?: string } = JSON.parse(data);

        if (parsed.text) {
          onChunk(parsed.text);
        }
      }
    }

    buffer += decoder.decode();

    if (buffer.trim()) {
      const dataLine = buffer
        .split("\n")
        .find((line) => line.startsWith("data: "));

      if (dataLine && dataLine.slice(6) !== "[DONE]") {
        const parsed: { text?: string } = JSON.parse(dataLine.slice(6));

        if (parsed.text) {
          onChunk(parsed.text);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
