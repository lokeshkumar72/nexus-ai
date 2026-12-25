import mongoose, { Schema, type Document } from "mongoose";

export interface IConversationFolder extends Document {
  id: string;
  name: string;
  createdAt: number;
}

const folderSchema = new Schema<IConversationFolder>({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  createdAt: { type: Number, required: true },
});

const ConversationFolder = mongoose.model<IConversationFolder>(
  "ConversationFolder",
  folderSchema
);

export default ConversationFolder;
