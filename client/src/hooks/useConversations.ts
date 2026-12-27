import { useEffect, useRef, useState } from "react";
import type { Conversation, ConversationFolder, ConversationTag, Message } from "../types/chat";
import { createConversation, generateChatTitle } from "../utils/chat";
import { loadConversations, saveConversations, loadActiveChatId, saveActiveChatId, loadFolders, saveFolders, loadTags, saveTags } from "../utils/storage";
import { ConversationSyncConflictError, getConversationData, syncConversationData } from "../services/conversation.service";
import { useAuth } from "../context/AuthContext";

export function useConversations() {
  const { user } = useAuth();
  const userId = user?.id ?? "";

  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const saved = userId ? loadConversations(userId) : [];
    return saved.length > 0 ? saved : [createConversation()];
  });

  const [folders, setFolders] = useState<ConversationFolder[]>(() =>
    userId ? loadFolders(userId) : []
  );

  const [tags, setTags] = useState<ConversationTag[]>(() =>
    userId ? loadTags(userId) : []
  );

  const [isInitialized, setIsInitialized] = useState(false);
  const [canSync, setCanSync] = useState(false);
  const [initializedUserId, setInitializedUserId] = useState("");
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "synced" | "error">("idle");
  const [syncError, setSyncError] = useState("");
  const [syncConflict, setSyncConflict] = useState(false);
  const cloudSyncVersionRef = useRef(0);
  const syncVersionRef = useRef(0);

  const initializedUserIdRef = useRef("");
  const previousUserIdRef = useRef(userId);

  if (previousUserIdRef.current !== userId) {
    previousUserIdRef.current = userId;
    initializedUserIdRef.current = "";
  }

  const [activeConversationId, setActiveConversationId] = useState<string>(() => {
    const saved = userId ? loadConversations(userId) : [];
    const activeId = userId ? loadActiveChatId(userId) : "";

    return saved.some((conversation) => conversation.id === activeId)
      ? activeId
      : saved[0]?.id ?? "";
  });

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;

    const initializeConversations = async () => {
      setIsInitialized(false);
      setCanSync(false);
      cloudSyncVersionRef.current = 0;
      syncVersionRef.current += 1;
      setSyncStatus("idle");
      setSyncError("");
      setSyncConflict(false);

      const restoreLocalData = () => {
        const localConversations = loadConversations(userId);
        const localFolders = loadFolders(userId);
        const localTags = loadTags(userId);

        const loadedConversations =
          localConversations.length > 0
            ? localConversations
            : [createConversation()];

        setConversations(loadedConversations);
        setFolders(localFolders);
        setTags(localTags);

        const savedActiveId = loadActiveChatId(userId);

        setActiveConversationId(
          loadedConversations.some(
            (conversation) => conversation.id === savedActiveId
          )
            ? savedActiveId
            : loadedConversations[0].id
        );
      };

      try {
        const remoteData = await getConversationData();

        if (cancelled) return;
        cloudSyncVersionRef.current = remoteData.syncVersion;

        const hasRemoteData =
          remoteData.conversations.length > 0 ||
          remoteData.folders.length > 0 ||
          remoteData.tags.length > 0;

        if (hasRemoteData) {
          const loadedConversations =
            remoteData.conversations.length > 0
              ? remoteData.conversations
              : [createConversation()];

          setConversations(loadedConversations);
          setFolders(remoteData.folders);
          setTags(remoteData.tags);

          const savedActiveId = loadActiveChatId(userId);

          setActiveConversationId(
            loadedConversations.some(
              (conversation) => conversation.id === savedActiveId
            )
              ? savedActiveId
              : loadedConversations[0].id
          );
        } else {
          restoreLocalData();
        }

        setCanSync(true);
      } catch (error) {
        console.error("Failed to initialize conversation data:", error);

        if (!cancelled) {
          restoreLocalData();
          setSyncStatus("error");
          setSyncError(
            error instanceof Error
              ? error.message
              : "Could not load cloud conversations. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          initializedUserIdRef.current = userId;
          setInitializedUserId(userId);
          setIsInitialized(true);
        }
      }
    };
    void initializeConversations();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId || initializedUserIdRef.current !== userId || initializedUserId !== userId || !isInitialized || !canSync || syncConflict) return;

    const version = ++syncVersionRef.current;
    const snapshot = { conversations, folders, tags };
    const expectedSyncVersion = cloudSyncVersionRef.current;

    const timeoutId = window.setTimeout(() => {
      setSyncStatus("syncing");
      setSyncError("");
      setSyncConflict(false);

      void syncConversationData(snapshot, expectedSyncVersion, (nextVersion) => {
        cloudSyncVersionRef.current = nextVersion;
      })
        .then(() => {
          if (syncVersionRef.current !== version) return;
          setSyncStatus("synced");
          setSyncError("");
      setSyncConflict(false);
        })
        .catch((error) => {
          if (syncVersionRef.current !== version) return;

          console.error("Failed to sync conversation data:", error);
          setSyncConflict((current) => current || error instanceof ConversationSyncConflictError);
          setSyncStatus("error");
          setSyncError(
            error instanceof Error
              ? error.message
              : "Could not sync conversation data. Please try again."
          );
        });
    }, 1000);

    return () => window.clearTimeout(timeoutId);
  }, [userId, initializedUserId, conversations, folders, tags, isInitialized, canSync, syncConflict]);

  useEffect(() => {
    if (!userId || initializedUserIdRef.current !== userId || initializedUserId !== userId || !isInitialized) return;
    saveConversations(userId, conversations);
  }, [userId, initializedUserId, conversations, isInitialized]);

  useEffect(() => {
    if (!userId || initializedUserIdRef.current !== userId || initializedUserId !== userId || !isInitialized) return;
    saveFolders(userId, folders);
  }, [userId, initializedUserId, folders, isInitialized]);

  useEffect(() => {
    if (!userId || initializedUserIdRef.current !== userId || initializedUserId !== userId || !isInitialized) return;
    saveTags(userId, tags);
  }, [userId, initializedUserId, tags, isInitialized]);

  useEffect(() => {
    if (!activeConversationId && conversations.length > 0) {
      setActiveConversationId(conversations[0].id);
    }
  }, [activeConversationId, conversations]);

  useEffect(() => {
    if (!userId || initializedUserIdRef.current !== userId || initializedUserId !== userId || !activeConversationId) return;
    saveActiveChatId(userId, activeConversationId);
  }, [userId, initializedUserId, activeConversationId]);
  const retrySync = async () => {
    if (!userId || initializedUserIdRef.current !== userId || initializedUserId !== userId || !isInitialized) return;

    const version = ++syncVersionRef.current;
    const snapshot = { conversations, folders, tags };
    const expectedSyncVersion = cloudSyncVersionRef.current;

    setSyncStatus("syncing");
    setSyncError("");

    try {
      if (syncConflict) {
        const remoteData = await getConversationData();

        if (syncVersionRef.current !== version) return;

        cloudSyncVersionRef.current = remoteData.syncVersion;

        setConversations(
          remoteData.conversations.length > 0
            ? remoteData.conversations
            : [createConversation()]
        );
        setFolders(remoteData.folders);
        setTags(remoteData.tags);
        setActiveConversationId(remoteData.conversations[0]?.id ?? "");

        setSyncConflict(false);
        setSyncStatus("synced");
        setSyncError("");
        return;
      }

      if (!canSync) {
        const remoteData = await getConversationData();

        if (syncVersionRef.current !== version) return;
        cloudSyncVersionRef.current = remoteData.syncVersion;

        const hasRemoteData =
          remoteData.conversations.length > 0 ||
          remoteData.folders.length > 0 ||
          remoteData.tags.length > 0;

        if (hasRemoteData) {
          setConversations(
            remoteData.conversations.length > 0
              ? remoteData.conversations
              : [createConversation()]
          );
          setFolders(remoteData.folders);
          setTags(remoteData.tags);
        }

        setCanSync(true);
        setSyncStatus("idle");
        setSyncError("");
      setSyncConflict(false);
        return;
      }

      await syncConversationData(snapshot, expectedSyncVersion, (nextVersion) => {
        cloudSyncVersionRef.current = nextVersion;
      });

      if (syncVersionRef.current !== version) return;

      setSyncStatus("synced");
      setSyncError("");
      setSyncConflict(false);
    } catch (error) {
      if (syncVersionRef.current !== version) return;
      setSyncConflict((current) => current || error instanceof ConversationSyncConflictError);

      setSyncStatus("error");
      setSyncError(
        error instanceof Error
          ? error.message
          : "Could not sync conversation data. Please try again."
      );
    }
  };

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
    isInitialized,
    syncStatus,
    syncError,
    retrySync,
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















