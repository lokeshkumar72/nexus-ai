import mongoose, { Schema, type Document } from "mongoose";

export interface IConversationFolder extends Document {
  id: string;
  userId: mongoose.Types.ObjectId;
  name: string;
  createdAt: number;
}

const folderSchema = new Schema<IConversationFolder>({
  id: { type: String, required: true },
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  name: { type: String, required: true },
  createdAt: { type: Number, required: true },
});

folderSchema.index({ userId: 1, id: 1 }, { unique: true });

const ConversationFolder = mongoose.model<IConversationFolder>(
  "ConversationFolder",
  folderSchema
);

export default ConversationFolder;
