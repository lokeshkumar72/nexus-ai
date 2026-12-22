export type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
  timestamp?: number;
  feedback?: "like" | "dislike" | null;
};

export type Conversation = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  pinned?: boolean;
  archived?: boolean;
  folderId?: string;
  tagIds?: string[];
  messages: Message[];
};



export type ConversationFolder = {
  id: string;
  name: string;
  createdAt: number;
};


export type ConversationTag = {
  id: string;
  name: string;
  color: string;
  createdAt: number;
};
