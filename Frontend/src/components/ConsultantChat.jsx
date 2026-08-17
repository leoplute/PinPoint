import { useEffect, useRef, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useChat } from "../contexts/ChatContext";
import { Link } from "react-router-dom";

const ALLOWED_ROUTES = new Set([
  "/",
  "/profile",
  "/filter",
  "/request-quote",
  "/prototype",
  "/techpack",
  "/messages",
]);

function isAllowedLinkDestination(to) {
  const pathname = to.split("?")[0].split("#")[0];
  return ALLOWED_ROUTES.has(pathname);
}

function renderMessageContent(content) {
  const lines = content.split("\n");

  return lines.map((line, lineIdx) => {
    const isBullet = line.trimStart().startsWith("- ");
    const text = isBullet ? line.trimStart().slice(2) : line;

    const parsed = parseInlineLinks(text);

    if (isBullet) {
      return (
        <li key={lineIdx} className="ml-4 list-disc">
          {parsed}
        </li>
      );
    }

    // empty line = spacer
    if (line.trim() === "") {
      return <div key={lineIdx} className="h-1" />;
    }

    return <div key={lineIdx}>{parsed}</div>;
  });
}

function parseInlineLinks(text) {
  const parts = [];
  const linkPattern = /\[([^\]]+)\]\((\/[^)]*)\)/g;
  let lastIndex = 0;
  let match;

  while ((match = linkPattern.exec(text)) !== null) {
    const [raw, label, to] = match;
    const start = match.index;

    if (start > lastIndex) {
      parts.push({ type: "text", value: text.slice(lastIndex, start) });
    }

    if (ALLOWED_ROUTES.has(to)) {
      parts.push({ type: "link", label, to });
    } else {
      parts.push({ type: "text", value: raw });
    }

    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    parts.push({ type: "text", value: text.slice(lastIndex) });
  }

  return parts.map((part, index) => {
    if (part.type === "link") {
      return (
        <Link
          key={`link-${index}`}
          to={part.to}
          className="text-blue-600 underline underline-offset-2 hover:text-blue-700"
        >
          {part.label}
        </Link>
      );
    }
    return <span key={`text-${index}`}>{part.value}</span>;
  });
}

export default function ConsultantChat({ showHeader = true, className = "" }) {
  const { authHeaders } = useAuth();
  const { messages, setMessages } = useChat();

  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef(null);
  const lastMessageCount = useRef(messages.length);

  useEffect(() => {
    if (messages.length === 0) return;
    if (messages.length >= lastMessageCount.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    lastMessageCount.current = messages.length;
  }, [messages.length]);

  async function handleSend(e) {
    e.preventDefault();
    if (!draft.trim() || isSending) return;

    const userMessage = { role: "user", content: draft.trim() };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);

    setDraft("");
    setIsSending(true);
    setError("");

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/consultant/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify({
          messages: nextMessages,
        }),
      });

      if (!res.ok) {
        throw new Error(`Backend error ${res.status}`);
      }

      const data = await res.json();
      const reply = data.reply || "No reply received.";

      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err) {
      setError(err.message || "Failed to send message.");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className={`flex h-full min-h-0 flex-col gap-4 ${className}`}>
      {showHeader && (
        <header>
          <h1 className="text-xl font-semibold text-gray-900">Consulting</h1>
          <p className="text-sm text-gray-500">Quick chat with the assistant.</p>
        </header>
      )}

      {error && (
        <div className="text-sm text-red-600 border border-red-200 bg-red-50 px-3 py-2 rounded">
          {error}
        </div>
      )}

      <div className="flex-1 min-h-0 border border-gray-200 rounded-lg p-3 bg-gray-50 overflow-y-auto space-y-2">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`max-w-xl rounded-lg px-3 py-2 text-sm ${
              msg.role === "user"
                ? "ml-auto bg-blue-100 text-blue-900"
                : "mr-auto bg-white text-gray-800 border border-gray-200"
            }`}
          >
            <div className="text-[11px] uppercase tracking-wide mb-1 text-gray-500">
              {msg.role === "user" ? "You" : "Assistant"}
            </div>
            <div>{renderMessageContent(msg.content)}</div>
          </div>
        ))}
        {messages.length === 0 && (
          <div className="text-center text-gray-400 text-sm">No messages yet.</div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a message"
          className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
        />
        <button
          type="submit"
          disabled={isSending}
          className="rounded bg-gray-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {isSending ? "Sending..." : "Send"}
        </button>
      </form>
    </div>
  );
}
