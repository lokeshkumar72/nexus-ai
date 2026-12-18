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
  messages: Message[];
};


