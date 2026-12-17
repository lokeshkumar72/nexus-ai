import "./App.css";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { lazy, Suspense } from "react";
const CodeBlock = lazy(() => import("./components/CodeBlock"));
import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  Plus,
  Menu,
  Sparkles,
  User,
  MessageSquare,
  Pencil,
  Trash2,
  Download,
} from "lucide-react";

import { useConversations } from "./hooks/useConversations";
import type { Message } from "./types/chat";
import { sendChatMessage } from "./services/chat.service";

function App() {
  const {
    conversations,
    activeConversation,
    activeConversationId,
    createNewChat,
    selectChat,
    addMessage,
    renameChat,
    deleteChat,
    clearAllChats,
  } = useConversations();

  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState("");
  const [chatSearch, setChatSearch] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const messages = activeConversation?.messages ?? [];
  const filteredConversations = conversations.filter((conversation) =>
    conversation.title.toLowerCase().includes(chatSearch.toLowerCase().trim())
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isTyping]);

  const handleSend = async () => {
    const trimmedInput = input.trim();

    if (!trimmedInput || isTyping || !activeConversation) return;

    const conversationId = activeConversation.id;

    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      timestamp: Date.now(),
      content: trimmedInput,
    };

    addMessage(userMessage);
    setInput("");
    setError("");
    setIsTyping(true);

    try {
      const aiResponse = await sendChatMessage(trimmedInput);

      const assistantMessage: Message = {
        id: Date.now(),
        role: "assistant",
        timestamp: Date.now(),
        content: aiResponse,
      };

      addMessageToConversation(conversationId, assistantMessage);
    } catch (error) {
      console.error("Gemini API error:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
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

  const handleNewChat = () => {
    createNewChat();
    setInput("");
    setError("");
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
  return (
    <div className="chat-app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Bot size={25} />
          </div>
          <h2>Nexus AI</h2>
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

        <div className="chat-history">
          <h3>Recent Chats</h3>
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
              }}
            >
              <MessageSquare size={16} />

              <span title={conversation.title}>
                {conversation.title}
              </span>

              <div className="chat-actions">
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
          <button className="menu-button" aria-label="Menu">
            <Menu size={21} />
          </button>

          <span>Nexus AI Assistant</span>

          <div className="online-status">
            <span className="status-dot" />
            Gemini AI
          </div>
        </header>

        <section className="chat-content">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-icon">
                <Sparkles size={30} />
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

                  <div className="message-content"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{ code({ className, children }) { const match = /language-(\w+)/.exec(className || ""); return match ? <Suspense fallback={<div className="code-loading">Loading code...</div>}><CodeBlock code={String(children).replace(/\n$/, "")} language={match[1]} /></Suspense> : <code className={className}>{children}</code>; } }}>{message.content}</ReactMarkdown></div>
                  <span className="message-timestamp">{new Date(message.timestamp ?? message.id).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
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
            Nexus AI is powered by Google Gemini.
          </p>
        </footer>
      </main>
    </div>
  );
}

export default App;


























