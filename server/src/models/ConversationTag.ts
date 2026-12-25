import mongoose, { Schema, type Document } from "mongoose";

export interface IConversationTag extends Document {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

const tagSchema = new Schema<IConversationTag>({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  color: { type: String, required: true, default: "#8b5cf6" },
  createdAt: { type: Number, required: true },
});

const ConversationTag = mongoose.model<IConversationTag>(
  "ConversationTag",
  tagSchema
);

export default ConversationTag;
