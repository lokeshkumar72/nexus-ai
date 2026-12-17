export interface ChatApiResponse {
  success: boolean;
  message: string;
  data: {
    role: "assistant";
    content: string;
  };
}

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api";

export async function sendChatMessage(message: string): Promise<string> {
  const response = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message }),
  });

  const result: ChatApiResponse = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Failed to get AI response.");
  }

  return result.data.content;
}
