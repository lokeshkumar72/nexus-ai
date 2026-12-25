import type { Request, Response } from "express";
import Conversation from "../models/Conversation";
import ConversationFolder from "../models/ConversationFolder";
import ConversationTag from "../models/ConversationTag";

type SyncItem = Record<string, unknown> & { id: string };

function prepareItems(items: SyncItem[], userId: string) {
  return items.map((item) => {
    const data = { ...item };

    delete data._id;
    delete data.__v;
    delete data.userId;

    return {
      updateOne: {
        filter: { userId, id: item.id },
        update: { $set: { ...data, userId } },
        upsert: true,
      },
    };
  });
}

function hasValidIds(items: unknown[]): items is SyncItem[] {
  return items.every(
    (item) =>
      item !== null &&
      typeof item === "object" &&
      typeof (item as Record<string, unknown>).id === "string" &&
      (item as Record<string, unknown>).id !== ""
  );
}

export async function getConversationData(req: Request, res: Response) {
  try {
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const userId = req.userId;

    const [conversations, folders, tags] = await Promise.all([
      Conversation.find({ userId }).sort({ updatedAt: -1 }).lean(),
      ConversationFolder.find({ userId }).sort({ createdAt: 1 }).lean(),
      ConversationTag.find({ userId }).sort({ createdAt: 1 }).lean(),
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
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const { conversations, folders, tags } = req.body;

    if (
      !Array.isArray(conversations) ||
      !Array.isArray(folders) ||
      !Array.isArray(tags) ||
      !hasValidIds(conversations) ||
      !hasValidIds(folders) ||
      !hasValidIds(tags)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation data.",
      });
    }

    const userId = req.userId;

    await Promise.all([
      conversations.length > 0
        ? Conversation.bulkWrite(prepareItems(conversations, userId))
        : Promise.resolve(),
      folders.length > 0
        ? ConversationFolder.bulkWrite(prepareItems(folders, userId))
        : Promise.resolve(),
      tags.length > 0
        ? ConversationTag.bulkWrite(prepareItems(tags, userId))
        : Promise.resolve(),
    ]);

    await Promise.all([
      Conversation.deleteMany({
        userId,
        id: { $nin: conversations.map((item) => item.id) },
      }),
      ConversationFolder.deleteMany({
        userId,
        id: { $nin: folders.map((item) => item.id) },
      }),
      ConversationTag.deleteMany({
        userId,
        id: { $nin: tags.map((item) => item.id) },
      }),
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
