import { useEffect, useState } from "react";
import type { Conversation, ConversationFolder, ConversationTag, Message } from "../types/chat";
import { createConversation, generateChatTitle } from "../utils/chat";
import { loadConversations, saveConversations, loadActiveChatId, saveActiveChatId, loadFolders, saveFolders, loadTags, saveTags } from "../utils/storage";

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const savedConversations = loadConversations();

    return savedConversations.length > 0
      ? savedConversations
      : [createConversation()];
  });

  const [folders, setFolders] = useState<ConversationFolder[]>(() => loadFolders());
  const [tags, setTags] = useState<ConversationTag[]>(() => loadTags());

  const [activeConversationId, setActiveConversationId] = useState<string>(
    () => {
      const savedConversations = loadConversations();
      const savedActiveChatId = loadActiveChatId();

      return savedConversations.some(
        (conversation) => conversation.id === savedActiveChatId
      )
        ? savedActiveChatId
        : savedConversations[0]?.id ?? "";
    }
  );

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    saveFolders(folders);
  }, [folders]);

  useEffect(() => {
    saveTags(tags);
  }, [tags]);

  useEffect(() => {
    if (!activeConversationId && conversations.length > 0) {
      setActiveConversationId(conversations[0].id);
    }
  }, [activeConversationId, conversations]);

  useEffect(() => {
    if (activeConversationId) {
      saveActiveChatId(activeConversationId);
    }
  }, [activeConversationId]);

  const activeConversation =
    conversations.find(
      (conversation) => conversation.id === activeConversationId
    ) ?? conversations[0];

  const createFolder = (name: string) => {
    const trimmedName = name.trim();

    if (!trimmedName) return;

    const alreadyExists = folders.some(
      (folder) => folder.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (alreadyExists) return;

    const newFolder: ConversationFolder = {
      id: crypto.randomUUID(),
      name: trimmedName,
      createdAt: Date.now(),
    };

    setFolders((previous) => [...previous, newFolder]);
  };
  const renameFolder = (id: string, newName: string) => {
    const trimmedName = newName.trim();

    if (!trimmedName) return;

    const alreadyExists = folders.some(
      (folder) =>
        folder.id !== id &&
        folder.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (alreadyExists) return;

    setFolders((previous) =>
      previous.map((folder) =>
        folder.id === id ? { ...folder, name: trimmedName } : folder
      )
    );
  };
  const deleteFolder = (id: string) => {
    setFolders((previous) =>
      previous.filter((folder) => folder.id !== id)
    );

    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.folderId === id
          ? { ...conversation, folderId: undefined }
          : conversation
      )
    );
  };
  const moveChatToFolder = (conversationId: string, folderId?: string) => {
    if (folderId && !folders.some((folder) => folder.id === folderId)) {
      return;
    }

    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === conversationId
          ? { ...conversation, folderId }
          : conversation
      )
    );
  };
  const createTag = (name: string, color = "#8b5cf6") => {
    const trimmedName = name.trim();

    if (!trimmedName) return;

    const alreadyExists = tags.some(
      (tag) => tag.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (alreadyExists) return;

    const newTag: ConversationTag = {
      id: crypto.randomUUID(),
      name: trimmedName,
      color,
      createdAt: Date.now(),
    };

    setTags((previous) => [...previous, newTag]);
  };
  const renameTag = (id: string, newName: string) => {
    const trimmedName = newName.trim();

    if (!trimmedName) return;

    const alreadyExists = tags.some(
      (tag) =>
        tag.id !== id &&
        tag.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (alreadyExists) return;

    setTags((previous) =>
      previous.map((tag) =>
        tag.id === id ? { ...tag, name: trimmedName } : tag
      )
    );
  };
  const deleteTag = (id: string) => {
    setTags((previous) =>
      previous.filter((tag) => tag.id !== id)
    );

    setConversations((previous) =>
      previous.map((conversation) => ({
        ...conversation,
        tagIds: conversation.tagIds?.filter((tagId) => tagId !== id),
      }))
    );
  };
  const toggleChatTag = (conversationId: string, tagId: string) => {
    if (!tags.some((tag) => tag.id === tagId)) return;

    setConversations((previous) =>
      previous.map((conversation) => {
        if (conversation.id !== conversationId) return conversation;

        const currentTagIds = conversation.tagIds ?? [];
        const alreadyAssigned = currentTagIds.includes(tagId);

        return {
          ...conversation,
          tagIds: alreadyAssigned
            ? currentTagIds.filter((id) => id !== tagId)
            : [...currentTagIds, tagId],
        };
      })
    );
  };
  const createNewChat = () => {
    const newConversation = createConversation();

    setConversations((previous) => [newConversation, ...previous]);
    setActiveConversationId(newConversation.id);
  };

  const selectChat = (id: string) => {
    setActiveConversationId(id);
  };

  const addMessage = (message: Message) => {
    if (!activeConversation) return;

    setConversations((previous) =>
      previous.map((conversation) => {
        if (conversation.id !== activeConversation.id) {
          return conversation;
        }

        const isFirstUserMessage =
          message.role === "user" && conversation.messages.length === 0;

        return {
          ...conversation,
          title: isFirstUserMessage
            ? generateChatTitle(message.content)
            : conversation.title,
          updatedAt: Date.now(),
          messages: [...conversation.messages, message],
        };
      })
    );
  };

  const updateMessage = (
    conversationId: string,
    messageId: number,
    updatedMessage: Message
  ) => {
    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === conversationId
          ? {
              ...conversation,
              updatedAt: Date.now(),
              messages: conversation.messages.map((message) =>
                message.id === messageId ? updatedMessage : message
              ),
            }
          : conversation
      )
    );
  };

  const deleteMessage = (conversationId: string, messageId: number) => {
    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === conversationId
          ? {
              ...conversation,
              updatedAt: Date.now(),
              messages: conversation.messages.filter(
                (message) => message.id !== messageId
              ),
            }
          : conversation
      )
    );
  };

  const renameChat = (id: string, newTitle: string) => {
    const trimmedTitle = newTitle.trim();

    if (!trimmedTitle) return;

    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === id
          ? { ...conversation, title: trimmedTitle, updatedAt: Date.now() }
          : conversation
      )
    );
  };

  const togglePinChat = (id: string) => {
    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === id
          ? { ...conversation, pinned: !conversation.pinned }
          : conversation
      )
    );
  };
  const toggleArchiveChat = (id: string) => {
    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === id
          ? { ...conversation, archived: !conversation.archived }
          : conversation
      )
    );
  };
  const deleteChat = (id: string) => {
    const remainingConversations = conversations.filter(
      (conversation) => conversation.id !== id
    );

    if (remainingConversations.length === 0) {
      const newConversation = createConversation();

      setConversations([newConversation]);
      setActiveConversationId(newConversation.id);
      return;
    }

    setConversations(remainingConversations);

    if (activeConversationId === id) {
      setActiveConversationId(remainingConversations[0].id);
    }
  };

  const clearAllChats = () => {
    const newConversation = createConversation();

    setConversations([newConversation]);
    setActiveConversationId(newConversation.id);
  };

  return {
    conversations,
    folders,
    tags,
    activeConversation,
    createTag,
    renameTag,
    deleteTag,
    toggleChatTag,
    activeConversationId,
    createFolder,
    renameFolder,
    deleteFolder,
    moveChatToFolder,
    createNewChat,
    selectChat,
    addMessage,
    updateMessage,
    deleteMessage,
    renameChat,
    togglePinChat,
    toggleArchiveChat,
    deleteChat,
    clearAllChats,
  };
}








