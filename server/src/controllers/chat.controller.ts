import type { Request, Response } from "express";
import {
  generateGeminiResponse,
  streamGeminiResponse,
} from "../services/gemini.service";
import {
  generateOpenAIResponse,
  streamOpenAIResponse,
} from "../services/openai.service";

type ChatHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

type AIProvider = "gemini" | "openai";

function validateProvider(provider: unknown): AIProvider | null {
  if (provider === undefined) {
    return "gemini";
  }

  if (provider === "gemini" || provider === "openai") {
    return provider;
  }

  return null;
}

function validateHistory(history: unknown): ChatHistoryMessage[] | null {
  if (history === undefined) {
    return [];
  }

  if (!Array.isArray(history)) {
    return null;
  }

  const validHistory: ChatHistoryMessage[] = [];

  for (const item of history) {
    if (
      !item ||
      typeof item !== "object" ||
      (item.role !== "user" && item.role !== "assistant") ||
      typeof item.content !== "string" ||
      !item.content.trim()
    ) {
      return null;
    }

    validHistory.push({
      role: item.role,
      content: item.content.trim().slice(0, 4000),
    });
  }

  return validHistory.slice(-20);
}

async function generateAIResponse(
  provider: AIProvider,
  message: string,
  history: ChatHistoryMessage[],
): Promise<string> {
  if (provider === "openai") {
    return generateOpenAIResponse(message, history);
  }

  return generateGeminiResponse(message, history);
}

function streamAIResponse(
  provider: AIProvider,
  message: string,
  history: ChatHistoryMessage[],
): AsyncGenerator<string> {
  if (provider === "openai") {
    return streamOpenAIResponse(message, history);
  }

  return streamGeminiResponse(message, history);
}

export async function sendMessage(req: Request, res: Response) {
  try {
    const { message, history, provider: requestedProvider } = req.body ?? {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid message.",
      });
    }

    const provider = validateProvider(requestedProvider);

    if (!provider) {
      return res.status(400).json({
        success: false,
        message: "Unsupported AI provider. Choose Gemini or OpenAI.",
      });
    }

    const conversationHistory = validateHistory(history);

    if (!conversationHistory) {
      return res.status(400).json({
        success: false,
        message: "Conversation history is invalid.",
      });
    }

    const response = await generateAIResponse(
      provider,
      message.trim(),
      conversationHistory,
    );

    return res.status(200).json({
      success: true,
      message: "Response generated successfully.",
      data: {
        role: "assistant",
        content: response,
      },
    });
  } catch (error) {
    console.error("Chat controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate AI response. Please try again.",
    });
  }
}

export async function streamMessage(req: Request, res: Response) {
  try {
    const { message, history, provider: requestedProvider } = req.body ?? {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid message.",
      });
    }

    const provider = validateProvider(requestedProvider);

    if (!provider) {
      return res.status(400).json({
        success: false,
        message: "Unsupported AI provider. Choose Gemini or OpenAI.",
      });
    }

    const conversationHistory = validateHistory(history);

    if (!conversationHistory) {
      return res.status(400).json({
        success: false,
        message: "Conversation history is invalid.",
      });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    for await (const chunk of streamAIResponse(
      provider,
      message.trim(),
      conversationHistory,
    )) {
      if (res.destroyed) return;

      res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
    }

    if (!res.destroyed) {
      res.write("data: [DONE]\n\n");
      res.end();
    }
  } catch (error) {
    console.error(
      "Chat streaming controller error:",
      error instanceof Error ? error.stack : error,
    );

    if (!res.destroyed && res.headersSent) {
      res.write(
        `event: error\ndata: ${JSON.stringify({
          message: "Failed to generate AI response. Please try again.",
        })}\n\n`,
      );
      res.end();
    } else if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: "Failed to generate AI response. Please try again.",
      });
    }
  }
}
