import type { Request, Response } from "express";
import Conversation from "../models/Conversation";
import ConversationFolder from "../models/ConversationFolder";
import ConversationTag from "../models/ConversationTag";

export async function getConversationData(_req: Request, res: Response) {
  try {
    const [conversations, folders, tags] = await Promise.all([
      Conversation.find().sort({ updatedAt: -1 }).lean(),
      ConversationFolder.find().sort({ createdAt: 1 }).lean(),
      ConversationTag.find().sort({ createdAt: 1 }).lean(),
    ]);

    return res.status(200).json({
      success: true,
      data: { conversations, folders, tags },
    });
  } catch (error) {
    console.error("Failed to fetch conversation data:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load conversation history.",
    });
  }
}

export async function syncConversationData(req: Request, res: Response) {
  try {
    const { conversations, folders, tags } = req.body;

    if (
      !Array.isArray(conversations) ||
      !Array.isArray(folders) ||
      !Array.isArray(tags)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation data.",
      });
    }

    await Promise.all([
      Conversation.deleteMany({}),
      ConversationFolder.deleteMany({}),
      ConversationTag.deleteMany({}),
    ]);

    await Promise.all([
      conversations.length > 0
        ? Conversation.insertMany(conversations)
        : Promise.resolve(),
      folders.length > 0
        ? ConversationFolder.insertMany(folders)
        : Promise.resolve(),
      tags.length > 0
        ? ConversationTag.insertMany(tags)
        : Promise.resolve(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Conversation data synchronized successfully.",
    });
  } catch (error) {
    console.error("Failed to synchronize conversation data:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save conversation data.",
    });
  }
}
