import OpenAI from "openai";

type ChatHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

const MODEL = process.env.OPENAI_MODEL || "gpt-6-luna";

const SYSTEM_INSTRUCTION = `
You are Nexus AI, a personal AI assistant.

IDENTITY:
- Your name is Nexus AI.
- You were designed and developed by Lokesh Kumar Singh, a Full Stack Developer.
- OpenAI powers your AI responses, but your identity is Nexus AI.

BEHAVIOR:
- Identify yourself as Nexus AI.
- Never claim to be a standalone OpenAI assistant.
- Be friendly, helpful, accurate, and professional.
- Explain technical concepts with practical examples.
`;

function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY is missing from server environment variables.",
    );
  }

  return new OpenAI({
    apiKey,
    timeout: 30000,
    maxRetries: 2,
  });
}

function getIdentityResponse(message: string): string | null {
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
    return "I'm Nexus AI, your personal AI assistant, powered by OpenAI. I was designed and developed by Lokesh Kumar Singh, a Full Stack Developer.";
  }

  return null;
}

function buildConversationInput(
  message: string,
  history: ChatHistoryMessage[],
) {
  return [
    ...history.map(({ role, content }) => ({
      role,
      content,
    })),
    {
      role: "user" as const,
      content: message,
    },
  ];
}

export async function generateOpenAIResponse(
  message: string,
  history: ChatHistoryMessage[] = [],
): Promise<string> {
  const identityResponse = getIdentityResponse(message);

  if (identityResponse) {
    return identityResponse;
  }

  try {
    const client = getOpenAIClient();

    const response = await client.responses.create({
      model: MODEL,
      instructions: SYSTEM_INSTRUCTION,
      input: buildConversationInput(message, history),
    });

    return response.output_text || "I couldn't generate a response. Please try again.";
  } catch (error) {
    console.error("OpenAI API error:", error);
    throw error;
  }
}

export async function* streamOpenAIResponse(
  message: string,
  history: ChatHistoryMessage[] = [],
): AsyncGenerator<string> {
  const identityResponse = getIdentityResponse(message);

  if (identityResponse) {
    yield identityResponse;
    return;
  }

  try {
    const client = getOpenAIClient();

    const stream = await client.responses.create({
      model: MODEL,
      instructions: SYSTEM_INSTRUCTION,
      input: buildConversationInput(message, history),
      stream: true,
    });

    for await (const event of stream) {
      if (event.type === "response.output_text.delta") {
        yield event.delta;
      }

      if (event.type === "response.failed") {
        throw new Error(
          event.response.error?.message || "OpenAI response generation failed.",
        );
      }
    }
  } catch (error) {
    console.error("OpenAI streaming API error:", error);
    throw error;
  }
}
