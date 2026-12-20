import { useEffect, useRef, useState } from "react";
import {
  MessageCircle,
  X,
  ArrowUpRight,
  Send,
  RotateCcw,
  Bot,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useResource } from "../../hooks/use-resource";
import { useSupportChat } from "./use-support-chat";
import "./chatbot.css";

const suggestions = [
  "How do I book for my parents?",
  "How do quotations work?",
  "Can I book a service for later?",
  "How do I download a receipt?",
];
const pageNames: Record<string, string> = {
  "/discover": "Find services",
  "/customer/family": "Family profiles",
  "/bookings": "My bookings",
  "/customer/saved": "Saved providers",
  "/customer/spending": "Spending & receipts",
  "/notifications": "Notifications",
  "/account": "Account",
};

export function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const status = useResource<{ enabled: boolean }>(
    open ? "/chatbot/status" : null,
  );
  const chat = useSupportChat();
  const bottom = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const ready = !!status.data?.enabled && !status.loading && !status.error;
  const close = () => {
    setOpen(false);
    launcher.current?.focus();
  };

  useEffect(() => {
    if (open) bottom.current?.scrollIntoView({ block: "nearest" });
  }, [open, chat.messages, chat.busy, chat.error]);

  useEffect(() => {
    if (open && ready) input.current?.focus({ preventScroll: true });
  }, [open, ready]);

  return (
    <div className="haazir-chat">
      {open && (
        <section
          id="haazir-support-panel"
          className="chat-panel"
          aria-label="Haazir support"
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        >
          <header className="chat-header">
            <div className="chat-mark">
              <Bot size={24} />
            </div>
            <div className="chat-header-title">
              <strong>Haazir assistant</strong>
              <span>Help with your bookings</span>
            </div>
            <button
              type="button"
              className="chat-header-button"
              title="Clear chat"
              aria-label="Clear chat"
              onClick={chat.clear}
              disabled={chat.busy}
            >
              <RotateCcw size={17} />
            </button>
            <button
              type="button"
              className="chat-header-button"
              title="Close chat"
              aria-label="Close chat"
              onClick={close}
            >
              <X size={20} />
            </button>
          </header>
          <div
            className="chat-thread"
            role="log"
            aria-live="polite"
            aria-label="Messages"
          >
            <div className="chat-bubble assistant">
              Hi! I'm Haazir's support assistant. Ask me about booking a
              service, family profiles, quotations, or payments.
            </div>
            {!chat.messages.length && ready && (
              <div className="chat-suggestions">
                {suggestions.map((message) => (
                  <button
                    type="button"
                    key={message}
                    disabled={chat.busy}
                    onClick={() => void chat.send(message)}
                  >
                    {message}
                    <ArrowUpRight size={14} />
                  </button>
                ))}
              </div>
            )}
            {status.loading && (
              <p className="chat-muted" role="status">
                Checking availability…
              </p>
            )}
            {status.error && (
              <div className="chat-error" role="alert">
                {status.error}{" "}
                <button type="button" onClick={status.reload}>
                  Retry
                </button>
              </div>
            )}
            {!status.loading &&
              !status.error &&
              status.data &&
              !status.data.enabled && (
                <p className="chat-muted">
                  Support chat is not available right now.
                </p>
              )}
            {chat.messages.map((m, i) => (
              <div key={i} className={"chat-bubble " + m.role}>
                {m.text}
                {m.path && pageNames[m.path] && (
                  <Link to={m.path} onClick={close} className="chat-link">
                    {pageNames[m.path]} <ArrowUpRight size={14} />
                  </Link>
                )}
              </div>
            ))}
            {chat.busy && (
              <div
                className="chat-bubble assistant chat-thinking"
                role="status"
              >
                Finding an answer…
              </div>
            )}
            {chat.error && (
              <p className="chat-error" role="alert">
                {chat.error}
              </p>
            )}
            <div ref={bottom} />
          </div>
          <form
            className="chat-composer"
            onSubmit={(e) => {
              e.preventDefault();
              if (ready) void chat.send(chat.draft);
            }}
          >
            <div className="chat-input-row">
              <textarea
                ref={input}
                aria-label="Ask Haazir"
                placeholder="Ask about Haazir…"
                value={chat.draft}
                maxLength={600}
                onChange={(e) => chat.setDraft(e.target.value)}
                disabled={!ready || chat.busy}
                rows={2}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    if (ready) void chat.send(chat.draft);
                  }
                }}
              />
              <button
                type="submit"
                aria-label="Send message"
                disabled={!ready || chat.busy || !chat.draft.trim()}
              >
                <Send size={19} />
              </button>
            </div>
            <small>
              AI-assisted FAQs only. Don't share personal details or passwords.
            </small>
          </form>
        </section>
      )}
      <button
        ref={launcher}
        type="button"
        className="chat-launcher"
        aria-label={open ? "Close Haazir support" : "Open Haazir support"}
        aria-expanded={open}
        aria-controls={open ? "haazir-support-panel" : undefined}
        onClick={() => (open ? close() : setOpen(true))}
      >
        {open ? (
          <X size={23} />
        ) : (
          <>
            <MessageCircle size={22} />
            <span>Need help?</span>
          </>
        )}
      </button>
    </div>
  );
}
