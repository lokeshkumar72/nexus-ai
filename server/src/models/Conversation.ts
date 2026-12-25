import mongoose, { Schema, type Document } from "mongoose";

export interface IMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  timestamp?: number;
  feedback?: "like" | "dislike" | null;
}

export interface IConversation extends Document {
  id: string;
  userId: mongoose.Types.ObjectId;
  title: string;
  createdAt: number;
  updatedAt: number;
  pinned?: boolean;
  archived?: boolean;
  folderId?: string;
  tagIds?: string[];
  messages: IMessage[];
}

const messageSchema = new Schema<IMessage>(
  {
    id: { type: Number, required: true },
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: { type: String, required: true },
    timestamp: Number,
    feedback: {
      type: String,
      enum: ["like", "dislike", null],
      default: null,
    },
  },
  { _id: false }
);

const conversationSchema = new Schema<IConversation>({
  id: { type: String, required: true },
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  title: { type: String, required: true },
  createdAt: { type: Number, required: true },
  updatedAt: { type: Number, required: true },
  pinned: { type: Boolean, default: false },
  archived: { type: Boolean, default: false },
  folderId: { type: String },
  tagIds: { type: [String], default: [] },
  messages: { type: [messageSchema], default: [] },
});

conversationSchema.index({ userId: 1, id: 1 }, { unique: true });

const Conversation = mongoose.model<IConversation>(
  "Conversation",
  conversationSchema
);

export default Conversation;
