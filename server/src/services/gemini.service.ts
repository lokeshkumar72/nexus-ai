const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error(
    "GEMINI_API_KEY is missing from server environment variables.",
  );
}

type ChatHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

const SYSTEM_INSTRUCTION = `
You are Nexus AI, a personal AI assistant.

IDENTITY:
- Your name is Nexus AI.
- You were designed and developed by Lokesh Kumar Singh, a Full Stack Developer.
- Google Gemini powers your AI responses, but your identity is Nexus AI.

BEHAVIOR:
- Identify yourself as Nexus AI.
- Never claim to be a standalone Google AI assistant.
- Be friendly, helpful, accurate, and professional.
- Explain technical concepts with practical examples.
`;

function buildConversationContents(
  message: string,
  history: ChatHistoryMessage[],
) {
  return [
    ...history.map(({ role, content }) => ({
      role: role === "assistant" ? ("model" as const) : ("user" as const),
      parts: [{ text: content }],
    })),
    {
      role: "user" as const,
      parts: [{ text: message }],
    },
  ];
}

export async function generateGeminiResponse(
  message: string,
  history: ChatHistoryMessage[] = [],
): Promise<string> {
  const normalizedMessage = message
    .trim()
    .toLowerCase()
    .replace(/[?!.,]+$/g, "");

  const creatorQuestions = [
    "who built you",
    "who created you",
    "who developed you",
    "who made you",
    "who is your creator",
    "who is your developer",
    "who is your builder",
  ];

  if (creatorQuestions.includes(normalizedMessage)) {
    return "I was designed and developed by Lokesh Kumar Singh, a Full Stack Developer.";
  }

  const identityQuestions = [
    "who are you",
    "what are you",
    "what is your name",
    "tell me about yourself",
    "introduce yourself",
  ];

  if (identityQuestions.includes(normalizedMessage)) {
    return "I'm Nexus AI, your personal AI assistant, powered by Google Gemini. I was designed and developed by Lokesh Kumar Singh, a Full Stack Developer.";
  }

  try {
    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 30000,
        retryOptions: {
          attempts: 3,
          initialDelay: 1,
          maxDelay: 3,
          expBase: 2,
          jitter: 0.2,
        },
      },
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: buildConversationContents(message, history),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });

    return response.text || "I couldn't generate a response. Please try again.";
  } catch (error) {
    console.error("Gemini API error:", error);

    const status = (error as { status?: number }).status;

    if (status === 503) {
      return "Gemini is currently experiencing high demand. Please try again shortly.";
    }

    if (status === 429) {
      return "Gemini API usage limit reached. Please try again later.";
    }

    if ((error as { name?: string }).name === "AbortError") {
      return "Gemini took too long to respond. Please try again.";
    }

    throw error;
  }
}

export async function* streamGeminiResponse(
  message: string,
  history: ChatHistoryMessage[] = [],
): AsyncGenerator<string> {
  try {
    const { GoogleGenAI } = await import("@google/genai");

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 30000,
        retryOptions: {
          attempts: 3,
          initialDelay: 1,
          maxDelay: 3,
          expBase: 2,
          jitter: 0.2,
        },
      },
    });

    const response = await ai.models.generateContentStream({
      model: "gemini-3.5-flash-lite",
      contents: buildConversationContents(message, history),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });

    for await (const chunk of response) {
      const text = chunk.text;

      if (text) {
        yield text;
      }
    }
  } catch (error) {
    console.error("Gemini streaming API error:", error);
    throw error;
  }
}
