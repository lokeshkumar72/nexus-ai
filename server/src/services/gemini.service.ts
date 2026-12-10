const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is missing from server environment variables.");
}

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

export async function generateGeminiResponse(message: string): Promise<string> {
  const normalizedMessage = message.trim().toLowerCase().replace(/[?!.,]+$/g, "");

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
    return "I was designed and developed by Lokesh Kumar Singh, a Full Stack Developer. 🚀";
  }

  const identityQuestions = [
    "who are you",
    "what are you",
    "what is your name",
    "tell me about yourself",
    "introduce yourself",
  ];

  if (identityQuestions.includes(normalizedMessage)) {
    return "I'm Nexus AI, your personal AI assistant, powered by Google Gemini. I was designed and developed by Lokesh Kumar Singh, a Full Stack Developer. 🚀";
  }

  const { GoogleGenAI } = await import("@google/genai");

  const ai = new GoogleGenAI({ apiKey });

  const config = {
    systemInstruction: SYSTEM_INSTRUCTION,
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: message,
      config,
    });

    return response.text || "I couldn't generate a response. Please try again.";
  } catch (error) {
    const status = (error as { status?: number }).status;

    if (status !== 503) {
      throw error;
    }

    console.warn("Gemini 3.8 Flash is overloaded. Trying Flash-Lite fallback.");

    const fallbackResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: message,
      config,
    });

    return fallbackResponse.text || "I couldn't generate a response. Please try again.";
  }
}
