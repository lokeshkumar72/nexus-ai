import mongoose, { Schema, type Document } from "mongoose";

export interface IConversationTag extends Document {
  id: string;
  userId: mongoose.Types.ObjectId;
  name: string;
  color: string;
  createdAt: number;
}

const tagSchema = new Schema<IConversationTag>({
  id: { type: String, required: true },
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  name: { type: String, required: true },
  color: { type: String, default: "#8b5cf6" },
  createdAt: { type: Number, required: true },
});

tagSchema.index({ userId: 1, id: 1 }, { unique: true });

const ConversationTag = mongoose.model<IConversationTag>(
  "ConversationTag",
  tagSchema
);

export default ConversationTag;
