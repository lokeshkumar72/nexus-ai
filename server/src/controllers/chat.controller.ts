import type { Request, Response } from "express";
import { generateGeminiResponse } from "../services/gemini.service";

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
