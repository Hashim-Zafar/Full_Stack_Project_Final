import { useRef, useState } from "react";
import { api, errorText } from "../../api/client";
import type { ChatMessage, SupportReply } from "./chatbot-types";

export function useSupportChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const locked = useRef(false);

  async function send(value: string) {
    const message = value.trim();
    if (!message || message.length > 600 || locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    setDraft("");
    setMessages((old) => [
      ...old.slice(-38),
      { role: "customer", text: message },
    ]);
    try {
      const result = await api<SupportReply>("/chatbot/message", "POST", {
        message,
      });
      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          text: result.reply,
          path: result.path,
        },
      ]);
    } catch (e) {
      setError(errorText(e));
      setMessages((old) => old.slice(0, -1));
      setDraft(message);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  function clear() {
    if (locked.current) return;
    setMessages([]);
    setDraft("");
    setError("");
  }

  return { messages, draft, setDraft, busy, error, send, clear };
}
