import "./App.css";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { lazy, Suspense } from "react";
const CodeBlock = lazy(() => import("./components/CodeBlock"));
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Send,
  Plus,
  Menu,
  X,
  User,
  MessageSquare,
  Pencil,
  Pin,
  Archive,
  Trash2,
  Download,
  Copy,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";

import { useConversations } from "./hooks/useConversations";
import type { Message } from "./types/chat";
import { sendChatMessage, streamChatMessage } from "./services/chat.service";
import type { AIProvider } from "./services/chat.service";
import NexusLogo from "./components/NexusLogo";

const getCurrentTimestamp = () => Date.now();

function getChatErrorMessage(error: unknown, provider: AIProvider): string {
  const message =
    error instanceof Error ? error.message : "Something went wrong. Please try again.";

  if (
    provider === "openai" &&
    /credit_balance_exhausted|insufficient_quota|no credits remaining/i.test(message)
  ) {
    return "OpenAI GPT is temporarily unavailable because your API credits are exhausted. Please check your OpenAI API billing and try again.";
  }

  return message;
}

function ChatApp() {
  const {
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
  } = useConversations();

  const [input, setInput] = useState("");
  const [provider, setProvider] = useState<AIProvider>("gemini");
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState("");
  const [chatSearch, setChatSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [activeTagId, setActiveTagId] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<number | null>(null);
  const [editedContent, setEditedContent] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const messages = useMemo(() => activeConversation?.messages ?? [], [activeConversation?.messages]);
  const filteredConversations = conversations
    .filter((conversation) => Boolean(conversation.archived) === showArchived)
    .filter((conversation) =>
      showArchived || !activeFolderId || conversation.folderId === activeFolderId
    )
    .filter((conversation) =>
      !activeTagId || conversation.tagIds?.includes(activeTagId)
    )
    .filter((conversation) =>
      conversation.title.toLowerCase().includes(chatSearch.toLowerCase().trim())
    )
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt - a.updatedAt);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isTyping]);

  const handleCreateTag = () => {
    const tagName = window.prompt("Enter a tag name:");

    if (tagName?.trim()) {
      createTag(tagName);
    }
  };

  const handleRenameTag = (id: string, currentName: string) => {
    const newName = window.prompt("Rename tag:", currentName);

    if (newName?.trim()) {
      renameTag(id, newName);
    }
  };

  const handleDeleteTag = (id: string, name: string) => {
    const confirmed = window.confirm(`Delete tag "${name}"?`);

    if (confirmed) {
      deleteTag(id);
    }
  };
  const handleCreateFolder = () => {
    const folderName = window.prompt("Enter a folder name:");

    if (folderName?.trim()) {
      createFolder(folderName);
    }
  };

  const handleRenameFolder = (id: string, currentName: string) => {
    const newName = window.prompt("Rename folder:", currentName);

    if (newName?.trim()) {
      renameFolder(id, newName);
    }
  };

  const handleDeleteFolder = (id: string, name: string) => {
    const confirmed = window.confirm(`Delete folder "${name}"? Conversations will remain in Recent Chats.`);

    if (confirmed) {
      deleteFolder(id);

      if (activeFolderId === id) {
        setActiveFolderId(null);
      }
    }
  };

  const handleSend = async () => {
    const trimmedInput = input.trim();

    if (!trimmedInput || isTyping || !activeConversation) return;

    const conversationId = activeConversation.id;
    const conversationHistory = activeConversation.messages
      .filter(({ content }) => content.trim().length > 0)
      .map(({ role, content }) => ({ role, content }));

    const userMessage: Message = {
      id: getCurrentTimestamp(),
      role: "user",
      timestamp: getCurrentTimestamp(),
      content: trimmedInput,
    };

    addMessage(userMessage);
    setInput("");
    setError("");
    setIsTyping(true);

    const assistantMessage: Message = {
      id: getCurrentTimestamp() + 1,
      role: "assistant",
      timestamp: getCurrentTimestamp(),
      content: "",
    };

    addMessageToConversation(conversationId, assistantMessage);

    let streamedContent = "";

    try {
      await streamChatMessage(trimmedInput, conversationHistory, (chunk) => {
        streamedContent += chunk;

        updateMessage(conversationId, assistantMessage.id, {
          ...assistantMessage,
          content: streamedContent,
        });
      }, provider);
    } catch (error) {
      console.error(`${provider} streaming API error:`, error);

      deleteMessage(conversationId, assistantMessage.id);

      setError(getChatErrorMessage(error, provider));
    } finally {
      setIsTyping(false);
    }
  };
  const addMessageToConversation = (
    conversationId: string,
    message: Message
  ) => {
    if (activeConversationId === conversationId) {
      addMessage(message);
      return;
    }

    // Preserve the response for the original chat if the user switches chats.
    const savedConversation = conversations.find(
      (conversation) => conversation.id === conversationId
    );

    if (savedConversation) {
      // The conversation hook will be updated to support this case later.
      console.warn("Received a response for an inactive conversation.");
    }
  };

  const handleCopyMessage = async (message: string) => {
    try {
      await navigator.clipboard.writeText(message);
      window.alert("Message copied to clipboard!");
    } catch {
      window.alert("Unable to copy message. Please try again.");
    }
  };

  const handleRegenerate = async (messageId: number) => {
    if (!activeConversation || isTyping) return;

    const messages = activeConversation.messages;
    const messageIndex = messages.findIndex(
      (message) => message.id === messageId
    );

    if (messageIndex === -1) return;

    const previousUserMessage = messages
      .slice(0, messageIndex)
      .reverse()
      .find((message) => message.role === "user");

    if (!previousUserMessage) return;

    const conversationId = activeConversation.id;
    const conversationHistory = messages
      .slice(0, messages.findIndex((item) => item.id === previousUserMessage.id))
      .filter(({ content }) => content.trim().length > 0)
      .map(({ role, content }) => ({ role, content }));
    const originalMessage = messages[messageIndex];

    setIsTyping(true);
    setError("");

    try {
      const aiResponse = await sendChatMessage(previousUserMessage.content, conversationHistory, provider);

      updateMessage(conversationId, messageId, {
        ...originalMessage,
        content: aiResponse,
        timestamp: getCurrentTimestamp(),
      });
    } catch (error) {
      setError(getChatErrorMessage(error, provider));
    } finally {
      setIsTyping(false);
    }
  };

  const handleEditMessage = (message: Message) => {
    setEditingMessageId(message.id);
    setEditedContent(message.content);
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditedContent("");
  };

  const handleSaveEdit = async (messageId: number) => {
    if (!activeConversation || !editedContent.trim() || isTyping) return;

    const conversationId = activeConversation.id;

    const messages = activeConversation.messages;
    const messageIndex = messages.findIndex(
      (item) => item.id === messageId
    );

    if (messageIndex === -1) return;

    const message = messages[messageIndex];
    const nextMessage = messages[messageIndex + 1];
    const trimmedContent = editedContent.trim();
    const conversationHistory = messages
      .slice(0, messageIndex)
      .filter(({ content }) => content.trim().length > 0)
      .map(({ role, content }) => ({ role, content }));

    setIsTyping(true);
    setError("");

    updateMessage(conversationId, messageId, {
      ...message,
      content: trimmedContent,
      timestamp: getCurrentTimestamp(),
    });

    handleCancelEdit();

    try {
      const aiResponse = await sendChatMessage(trimmedContent, conversationHistory, provider);

      const assistantMessage: Message = {
        id: nextMessage?.role === "assistant" ? nextMessage.id : getCurrentTimestamp(),
        role: "assistant",
        timestamp: getCurrentTimestamp(),
        content: aiResponse,
        feedback: null,
      };

      if (nextMessage?.role === "assistant") {
        updateMessage(conversationId, nextMessage.id, assistantMessage);
      } else {
        addMessageToConversation(conversationId, assistantMessage);
      }
    } catch (error) {
      console.error("Edit regeneration error:", error);
      setError(getChatErrorMessage(error, provider));
    } finally {
      setIsTyping(false);
    }
  };
  const handleDeleteMessage = (messageId: number) => {
    if (!activeConversation || isTyping) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this message?"
    );

    if (!confirmed) return;

    deleteMessage(activeConversation.id, messageId);

    if (editingMessageId === messageId) {
      handleCancelEdit();
    }
  };

  const handleFeedback = (
    messageId: number,
    feedback: "like" | "dislike"
  ) => {
    if (!activeConversation) return;

    const message = activeConversation.messages.find(
      (item) => item.id === messageId
    );

    if (!message) return;

    updateMessage(activeConversation.id, messageId, {
      ...message,
      feedback: message.feedback === feedback ? null : feedback,
    });
  };
  const handleNewChat = () => {
    createNewChat();
    setInput("");
    setError("");
    setIsSidebarOpen(false);
  };

  const handleRename = (id: string, currentTitle: string) => {
    const newTitle = window.prompt("Enter a new chat title:", currentTitle);

    if (newTitle !== null) {
      renameChat(id, newTitle);
    }
  };

  const handleDelete = (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (confirmed) {
      deleteChat(id);
    }
  };

  const handleClearAllChats = () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete all conversations? This action cannot be undone."
    );

    if (confirmed) {
      clearAllChats();
      setChatSearch("");
      setInput("");
      setError("");
    }
  };

  const handleExport = () => {
    if (!activeConversation || activeConversation.messages.length === 0) {
      window.alert("There are no messages to export.");
      return;
    }

    const exportContent = [
      `# ${activeConversation.title}`,
      `Exported: ${new Date().toLocaleString()}`,
      "",
      ...activeConversation.messages.map(
        (message) =>
          `${message.role === "user" ? "You" : "Nexus AI"}:\n${message.content}`
      ),
    ].join("\n\n");

    const blob = new Blob([exportContent], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${activeConversation.title.replace(/[<>:"/\\|?*]/g, "-") || "nexus-chat"}.txt`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };
  if (!isInitialized) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        Loading your conversations...
      </div>
    );
  }

  return (
    <div className="chat-app">
      {isSidebarOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Close sidebar"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      <aside className={`sidebar ${isSidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <NexusLogo />
          </div>
          <h2 className="brand-wordmark" aria-label="Nexus AI">
            <span>Nexus</span>
            <strong>AI</strong>
          </h2>
          <button
            type="button"
            className="sidebar-close"
            aria-label="Close sidebar"
            onClick={() => setIsSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <button className="new-chat" onClick={handleNewChat}>
          <Plus size={18} />
          New Chat
        </button>

        <button className="export-chat" onClick={handleExport}>
          <Download size={17} />
          Export Current Chat
        </button>

        <button className="clear-all-chats" onClick={handleClearAllChats}>
          <Trash2 size={17} />
          Clear All Chats
        </button>

        <div className={`sync-status ${syncStatus}`}>
          <div className="sync-status-header">
            <span className="sync-status-indicator" />
            <span>
              {syncStatus === "syncing"
                ? "Syncing..."
                : syncStatus === "synced"
                  ? "Synced"
                  : syncStatus === "error"
                    ? "Sync failed"
                    : "Ready to sync"}
            </span>
            {syncStatus === "error" && (
              <button
                className="sync-retry-button"
                onClick={() => void retrySync()}
                title="Retry conversation sync"
              >
                <RefreshCw size={14} />
                Retry
              </button>
            )}
          </div>
          {syncStatus === "error" && syncError && (
            <p className="sync-error-message">{syncError}</p>
          )}
        </div>

        <div className="folder-section">
          <div className="folder-header">
            <h3>Folders</h3>
            <button
              className="create-folder-button"
              onClick={handleCreateFolder}
              title="Create folder"
            >
              <Plus size={15} />
              <span>New Folder</span>
            </button>
          </div>

          <button
            className={`folder-item ${activeFolderId === null ? "active" : ""}`}
            onClick={() => {
              setActiveFolderId(null);
              setShowArchived(false);
            }}
          >
            All Chats
          </button>

          {folders.map((folder) => (
            <div className="folder-row" key={folder.id}>
              <button
                className={`folder-item ${activeFolderId === folder.id ? "active" : ""}`}
                onClick={() => {
                  setActiveFolderId(folder.id);
                  setShowArchived(false);
                }}
              >
                {folder.name}
              </button>

              <button
                title="Rename folder"
                onClick={() => handleRenameFolder(folder.id, folder.name)}
              >
                <Pencil size={13} />
              </button>

              <button
                title="Delete folder"
                onClick={() => handleDeleteFolder(folder.id, folder.name)}
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>

        <div className="tag-section">
          <div className="tag-header">
            <h3>Tags</h3>
            <button
              className="create-tag-button"
              onClick={handleCreateTag}
              title="Create tag"
            >
              <Plus size={15} />
              <span>New Tag</span>
            </button>
          </div>

          <button
            className={`tag-item ${activeTagId === null ? "active" : ""}`}
            onClick={() => {
              setActiveTagId(null);
              setActiveFolderId(null);
              setShowArchived(false);
            }}
          >
            All Tags
          </button>

          {tags.map((tag) => (
            <div className="tag-row" key={tag.id}>
              <button
                className={`tag-item ${activeTagId === tag.id ? "active" : ""}`}
                onClick={() => {
                  setActiveTagId(tag.id);
                  setActiveFolderId(null);
                  setShowArchived(false);
                }}
              >
                <span
                  className="tag-dot"
                  style={{ backgroundColor: tag.color }}
                />
                {tag.name}
              </button>

              <button
                title="Rename tag"
                onClick={() => handleRenameTag(tag.id, tag.name)}
              >
                <Pencil size={13} />
              </button>

              <button
                title="Delete tag"
                onClick={() => handleDeleteTag(tag.id, tag.name)}
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
        <div className="chat-history">
          <div className="chat-history-header">
            <h3>{showArchived ? "Archived Chats" : "Recent Chats"}</h3>
            <button
              className="toggle-archived"
              onClick={() => {
                setShowArchived((previous) => !previous);
                setChatSearch("");
              }}
            >
              {showArchived ? "Recent" : "Archived"}
            </button>
          </div>
          <input type="search" className="chat-search" placeholder="Search chats..." value={chatSearch} onChange={(event) => setChatSearch(event.target.value)} />

          {filteredConversations.length === 0 ? (
            <p className="no-chats">No chats found.</p>
          ) : (
            filteredConversations.map((conversation) => (
            <div
              key={conversation.id}
              className={`chat-history-item ${
                conversation.id === activeConversationId ? "active" : ""
              }`}
              onClick={() => {
                selectChat(conversation.id);
                setInput("");
                setError("");
                setIsSidebarOpen(false);
              }}
            >
              <MessageSquare size={16} />

              <div className="chat-history-details">
                <span title={conversation.title}>
                  {conversation.pinned && <Pin size={13} className="pinned-indicator" />}
                  {conversation.title}
                </span>
                <small>
                  Updated {new Date(conversation.updatedAt).toLocaleDateString()}
                </small>

                {(conversation.tagIds ?? []).length > 0 && (
                  <div className="chat-tag-chips">
                    {tags
                      .filter((tag) => conversation.tagIds?.includes(tag.id))
                      .map((tag) => (
                        <button
                          key={tag.id}
                          className="chat-tag-chip"
                          style={{ borderColor: tag.color, color: tag.color }}
                          title={`Remove ${tag.name} tag`}
                          onClick={(event) => {
                            event.stopPropagation();
                            toggleChatTag(conversation.id, tag.id);
                          }}
                        >
                          {tag.name} Ã—
                        </button>
                      ))}
                  </div>
                )}
              </div>

              <div className="chat-actions">
                <select
                  className="move-chat-select"
                  title="Move conversation to folder"
                  aria-label="Move conversation to folder"
                  value={conversation.folderId ?? ""}
                  onClick={(event) => event.stopPropagation()}
                  onChange={(event) => {
                    event.stopPropagation();
                    const selectedFolderId = event.target.value;
                    moveChatToFolder(conversation.id, selectedFolderId || undefined);
                    console.log("Moved conversation:", conversation.id, "Folder:", selectedFolderId);
                  }}
                >
                  <option value="">No folder</option>
                  {folders.map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {folder.name}
                    </option>
                  ))}
                </select>

                <select
                  className="chat-tag-select"
                  title="Assign a tag"
                  aria-label="Assign a tag"
                  value=""
                  onClick={(event) => event.stopPropagation()}
                  onChange={(event) => {
                    event.stopPropagation();
                    const selectedTagId = event.target.value;
                    if (selectedTagId) {
                      toggleChatTag(conversation.id, selectedTagId);
                    }
                  }}
                >
                  <option value="">+ Tag</option>
                  {tags
                    .filter((tag) => !(conversation.tagIds ?? []).includes(tag.id))
                    .map((tag) => (
                      <option key={tag.id} value={tag.id}>
                        {tag.name}
                      </option>
                    ))}
                </select>

                <button
                  aria-label="Rename conversation"
                  title="Rename"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleRename(conversation.id, conversation.title);
                  }}
                >
                  <Pencil size={14} />
                </button>

                <button
                  aria-label={conversation.pinned ? "Unpin conversation" : "Pin conversation"}
                  title={conversation.pinned ? "Unpin" : "Pin"}
                  onClick={(event) => {
                    event.stopPropagation();
                    togglePinChat(conversation.id);
                  }}
                >
                  <Pin size={14} />
                </button>
                <button
                  aria-label={conversation.archived ? "Restore conversation" : "Archive conversation"}
                  title={conversation.archived ? "Restore" : "Archive"}
                  onClick={(event) => {
                    event.stopPropagation();

                    if (!conversation.archived && conversation.id === activeConversationId) {
                      const nextConversation = conversations.find(
                        (item) => item.id !== conversation.id && !item.archived
                      );

                      if (nextConversation) {
                        selectChat(nextConversation.id);
                      } else {
                        createNewChat();
                      }
                    }

                    toggleArchiveChat(conversation.id);
                  }}
                >
                  <Archive size={14} />
                </button>

                <button
                  aria-label="Delete conversation"
                  title="Delete"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleDelete(conversation.id);
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            ))
          )}
        </div>

        <div className="sidebar-bottom">
          <p>Personal AI Assistant</p>
          <span>Version 1.0.0</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button
            className="menu-button"
            aria-label="Toggle sidebar"
            aria-expanded={isSidebarOpen}
            onClick={() => setIsSidebarOpen((open) => !open)}
          >
            <Menu size={21} />
          </button>

          <div className="topbar-brand">
            <div className="topbar-logo">
              <NexusLogo />
            </div>
            <span className="topbar-wordmark">
              <span>Nexus</span>
              <strong>AI</strong>
              <small>Assistant</small>
            </span>
          </div>

          <div className="online-status">
            <span className="status-dot" />
            <select
              className="provider-select"
              value={provider}
              onChange={(event) => setProvider(event.target.value as AIProvider)}
              disabled={isTyping}
              aria-label="Select AI provider"
            >
              <option value="gemini">Gemini AI</option>
              <option value="openai">OpenAI GPT</option>
            </select>
          </div>
        </header>

        <section className="chat-content">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-icon">
                <NexusLogo />
              </div>

              <h1>Welcome to Nexus AI</h1>

              <p>
                Your intelligent personal assistant.
                What would you like to explore today?
              </p>

              <div className="suggestions">
                <button onClick={() => setInput("Explain React hooks")}>
                  Explain React hooks
                </button>

                <button onClick={() => setInput("Help me write code")}>
                  Help me write code
                </button>

                <button onClick={() => setInput("Give me project ideas")}>
                  Give me project ideas
                </button>
              </div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`message ${message.role}`}
                >
                  <div className="message-avatar">
                    {message.role === "user" ? (
                      <User size={19} />
                    ) : (
                      <Bot size={19} />
                    )}
                  </div>

                  {message.role === "user" && editingMessageId === message.id ? (
                    <div className="message-edit-form">
                      <textarea
                        className="message-edit-input"
                        value={editedContent}
                        onChange={(event) => setEditedContent(event.target.value)}
                        rows={3}
                      />
                      <div className="message-edit-actions">
                        <button
                          className="save-edit-button"
                          onClick={() => handleSaveEdit(message.id)}
                          disabled={!editedContent.trim() || isTyping}
                        >
                          Save & Regenerate
                        </button>
                        <button
                          className="cancel-edit-button"
                          onClick={handleCancelEdit}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="message-content"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{ code({ className, children }) { const match = /language-(\w+)/.exec(className || ""); return match ? <Suspense fallback={<div className="code-loading">Loading code...</div>}><CodeBlock code={String(children).replace(/\n$/, "")} language={match[1]} /></Suspense> : <code className={className}>{children}</code>; } }}>{message.content}</ReactMarkdown></div>
                  )}
                  <span className="message-timestamp">{new Date(message.timestamp ?? message.id).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  {message.role === "user" && editingMessageId !== message.id && (
                    <div className="message-actions">
                      <button
                        className="edit-message-button"
                        onClick={() => handleEditMessage(message)}
                        disabled={isTyping || editingMessageId !== null}
                        title="Edit message"
                      >
                        <Pencil size={14} />
                        Edit
                      </button>
                      <button
                        className="delete-message-button"
                        onClick={() => handleDeleteMessage(message.id)}
                        disabled={isTyping}
                        title="Delete message"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  )}
                  {message.role === "assistant" && (
                    <div className="message-actions">
                      <button
                        className="copy-message-button"
                        onClick={() => handleCopyMessage(message.content)}
                        title="Copy message"
                      >
                        <Copy size={14} />
                        Copy
                      </button>
                      <button
                        className="regenerate-message-button"
                        onClick={() => handleRegenerate(message.id)}
                        disabled={isTyping}
                        title="Regenerate response"
                      >
                        <RefreshCw size={14} />
                        Regenerate
                      </button>
                      <button
                        className={`feedback-button ${message.feedback === "like" ? "active like-active" : ""}`}
                        onClick={() => handleFeedback(message.id, "like")}
                        title="Helpful response"
                        disabled={isTyping}
                      >
                        <ThumbsUp size={14} />
                      </button>
                      <button
                        className={`feedback-button ${message.feedback === "dislike" ? "active dislike-active" : ""}`}
                        onClick={() => handleFeedback(message.id, "dislike")}
                        title="Unhelpful response"
                        disabled={isTyping}
                      >
                        <ThumbsDown size={14} />
                      </button>
                      <button
                        className="delete-message-button"
                        onClick={() => handleDeleteMessage(message.id)}
                        disabled={isTyping}
                        title="Delete message"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {isTyping && (
                <div className="message assistant">
                  <div className="message-avatar">
                    <Bot size={19} />
                  </div>
                  <div className="typing-indicator"><span></span><span></span><span></span></div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </section>

        <footer className="input-area">
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <form
            className="chat-form"
            onSubmit={(event) => {
              event.preventDefault();
              handleSend();
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Message Nexus AI..."
              disabled={isTyping}
            />

            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
            >
              <Send size={19} />
            </button>
          </form>

          <p className="disclaimer">
            {`Nexus AI is powered by ${provider === "gemini" ? "Google Gemini" : "OpenAI GPT"}.`}
          </p>
        </footer>
      </main>
    </div>
  );
}

export default ChatApp;





