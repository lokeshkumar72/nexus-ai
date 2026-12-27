import type { Request, Response } from "express";
import mongoose from "mongoose";
import Conversation from "../models/Conversation";
import ConversationFolder from "../models/ConversationFolder";
import ConversationTag from "../models/ConversationTag";
import User from "../models/User";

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

    const [conversations, folders, tags, user] = await Promise.all([
      Conversation.find({ userId }).sort({ updatedAt: -1 }).lean(),
      ConversationFolder.find({ userId }).sort({ createdAt: 1 }).lean(),
      ConversationTag.find({ userId }).sort({ createdAt: 1 }).lean(),
      User.findById(userId).select("syncVersion").lean(),
    ]);

    return res.status(200).json({
      success: true,
      data: { conversations, folders, tags, syncVersion: user?.syncVersion ?? 0 },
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
  if (!req.userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  const { conversations, folders, tags, syncVersion } = req.body;

  if (
    !Array.isArray(conversations) ||
    !Array.isArray(folders) ||
    !Array.isArray(tags) ||
    !hasValidIds(conversations) ||
    !hasValidIds(folders) ||
    !hasValidIds(tags) ||
    !Number.isInteger(syncVersion) ||
    syncVersion < 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid conversation data or sync version.",
    });
  }

  const userId = req.userId;
  let session: mongoose.ClientSession | undefined;

  try {
    session = await mongoose.startSession();
    let newSyncVersion = 0;

    await session.withTransaction(async () => {
      const versionFilter =
        syncVersion === 0
          ? {
              _id: userId,
              $or: [
                { syncVersion: 0 },
                { syncVersion: { $exists: false } },
              ],
            }
          : { _id: userId, syncVersion };

      const updatedUser = await User.findOneAndUpdate(
        versionFilter,
        { $inc: { syncVersion: 1 } },
        { new: true, session }
      ).select("syncVersion");

      if (!updatedUser) {
        const conflictError = new Error("SYNC_VERSION_CONFLICT");
        throw conflictError;
      }

      newSyncVersion = updatedUser.syncVersion;

      if (conversations.length > 0) {
        await Conversation.bulkWrite(
          prepareItems(conversations, userId),
          { session }
        );
      }

      if (folders.length > 0) {
        await ConversationFolder.bulkWrite(
          prepareItems(folders, userId),
          { session }
        );
      }

      if (tags.length > 0) {
        await ConversationTag.bulkWrite(
          prepareItems(tags, userId),
          { session }
        );
      }

      await Conversation.deleteMany(
        { userId, id: { $nin: conversations.map((item) => item.id) } },
        { session }
      );

      await ConversationFolder.deleteMany(
        { userId, id: { $nin: folders.map((item) => item.id) } },
        { session }
      );

      await ConversationTag.deleteMany(
        { userId, id: { $nin: tags.map((item) => item.id) } },
        { session }
      );
    });

    return res.status(200).json({
      success: true,
      message: "Conversation data synchronized successfully.",
      data: { syncVersion: newSyncVersion },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "SYNC_VERSION_CONFLICT") {
      return res.status(409).json({
        success: false,
        message: "Conversation data changed on another device. Reload before syncing.",
      });
    }

    console.error("Failed to synchronize conversation data:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save conversation data.",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}