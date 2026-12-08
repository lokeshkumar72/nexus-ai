import "./App.css";
import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  Plus,
  Menu,
  Sparkles,
  User,
} from "lucide-react";

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
};

function getDemoResponse(message: string): string {
  const text = message.toLowerCase();

  if (/hello|hi|hey|namaste/.test(text)) {
    return "Hello! 👋 Welcome to Nexus AI. I'm your personal AI assistant. How can I help you today?";
  }

  if (text.includes("react") || text.includes("hooks")) {
    return "React Hooks are functions that let you use React features inside functional components.\n\nSome important hooks:\n\n1. useState - Manages component state.\n2. useEffect - Handles side effects.\n3. useContext - Shares data between components.\n4. useRef - Stores values without triggering re-renders.\n5. useMemo - Memoizes calculated values.\n\nThese hooks help you build reusable and interactive React applications.";
  }

  if (text.includes("project") || text.includes("ideas")) {
    return "Here are 5 project ideas for your development journey:\n\n1. AI Chat Application - React, Node.js and AI APIs.\n2. Task Management App - MERN Stack and Socket.io.\n3. Expense Tracker - React and MongoDB.\n4. E-commerce Platform - Next.js and TypeScript.\n5. Developer Portfolio - React and Tailwind CSS.\n\nStart with a project that solves a real problem!";
  }

  if (
    text.includes("code") ||
    text.includes("programming") ||
    text.includes("developer")
  ) {
    return "I'd be happy to help with coding! 💻\n\nYou can ask me about:\n\n- JavaScript and TypeScript\n- React and Next.js\n- Node.js and Express\n- MongoDB and APIs\n- HTML and CSS\n\nNote: These are currently demo responses. Real AI-powered coding assistance will be connected later.";
  }

  if (
    text.includes("who built you") ||
    text.includes("who created you") ||
    text.includes("who developed you") ||
    text.includes("who is your developer") ||
    text.includes("who made you") ||
    text.includes("your creator") ||
    text.includes("your developer")
  ) {
    return "I was designed and developed by Lokesh Kumar Singh, a Full Stack Developer. He built Nexus AI to create a smart, helpful and personalized AI assistant. 🚀";
  }

  if (text.includes("who are you") || text.includes("what are you")) {
    return "I'm Nexus AI, your personal AI assistant. I'm currently running in demo mode while we build the application. Real AI integration with OpenAI or Gemini will come later.";
  }

  if (text.includes("thank")) {
    return "You're welcome! 😊 Let me know if you need help with anything else.";
  }

  return "Thanks for your message! I'm currently running in demo mode, so my responses are limited.\n\nOnce we integrate an AI provider such as OpenAI or Gemini, I'll be able to generate intelligent responses to your questions.";
}

function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isTyping]);

  const handleSend = () => {
    const trimmedInput = input.trim();

    if (!trimmedInput || isTyping) return;

    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      content: trimmedInput,
    };

    setMessages((previous) => [...previous, userMessage]);
    setInput("");
    setIsTyping(true);

    window.setTimeout(() => {
      const assistantMessage: Message = {
        id: Date.now() + 1,
        role: "assistant",
        content: getDemoResponse(trimmedInput),
      };

      setMessages((previous) => [...previous, assistantMessage]);
      setIsTyping(false);
    }, 700);
  };

  const handleNewChat = () => {
    setMessages([]);
    setInput("");
    setIsTyping(false);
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
            Demo Mode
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

                  <p>{message.content}</p>
                </div>
              ))}

              {isTyping && (
                <div className="message assistant">
                  <div className="message-avatar">
                    <Bot size={19} />
                  </div>
                  <p>Nexus AI is thinking...</p>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </section>

        <footer className="input-area">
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
            Nexus AI is running in demo mode. Responses are not AI-generated yet.
          </p>
        </footer>
      </main>
    </div>
  );
}

export default App;

