import type { Request, Response } from "express";
import {
  generateGeminiResponse,
  streamGeminiResponse,
} from "../services/gemini.service";

export async function sendMessage(req: Request, res: Response) {
  try {
    const { message } = req.body;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid message.",
      });
    }

    const response = await generateGeminiResponse(message.trim());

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
    const { message } = req.body;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid message.",
      });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    for await (const chunk of streamGeminiResponse(message.trim())) {
      if (res.destroyed) return;

      res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
    }

    if (!res.destroyed) {
      res.write("data: [DONE]\n\n");
      res.end();
    }
  } catch (error) {
    console.error("Chat streaming controller error:", error instanceof Error ? error.stack : error);

    if (!res.destroyed && res.headersSent) {
      res.write(
        `event: error\ndata: ${JSON.stringify({
          message: "Failed to generate AI response. Please try again.",
        })}\n\n`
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

