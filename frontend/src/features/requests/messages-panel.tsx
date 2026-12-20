import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { api, errorText } from "../../api/client";
import type { Message, Page } from "../../types";
import { Card, CardHead, ErrorAlert, Skeleton } from "../../components/ui";
import { relative } from "../../utils/format";
import { useAuth } from "../auth/auth-context";

const PAGE = 50;
const POLL_MS = 15_000;

/** Request chat between customer and provider. Polls while the tab is visible. */
export function MessagesPanel({ requestId, readOnly }: { requestId: string; readOnly: boolean }) {
  const { user } = useAuth();
  const path = `/requests/${requestId}/messages`;
  const [items, setItems] = useState<Message[] | null>(null);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      const head = await api<Page<Message>>(`${path}?limit=1&page=1`);
      const last = Math.max(1, Math.ceil(head.total / PAGE));
      const page = await api<Page<Message>>(`${path}?limit=${PAGE}&page=${last}`);
      setItems(page.items);
      setError("");
    } catch (e) {
      setError(errorText(e));
    }
  }

  useEffect(() => {
    void load();
    const t = setInterval(() => document.visibilityState === "visible" && void load(), POLL_MS);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [items?.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      await api(path, "POST", { content: text.trim() });
      setText("");
      await load();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card flush>
      <div className="card-section">
        <CardHead title="Messages" description={readOnly ? "Read-only conversation." : "Talk to the other party about this booking."} />
      </div>
      <div className="chat" ref={scroller}>
        {items === null && !error && <Skeleton rows={2} height={40} />}
        {items?.length === 0 && <p className="muted small chat-empty">No messages yet.</p>}
        {items?.map((m) => {
          const mine = m.senderId === user?.id;
          return (
            <div key={m.id} className={"bubble" + (mine ? " mine" : "")}>
              {!mine && <span className="who">{m.senderName ?? "Participant"}</span>}
              <p>{m.content}</p>
              <time>{relative(m.createdAt)}</time>
            </div>
          );
        })}
      </div>
      {error && (
        <div className="card-section">
          <ErrorAlert message={error} retry={() => void load()} />
        </div>
      )}
      {!readOnly && (
        <form className="chat-input" onSubmit={send}>
          <input aria-label="Message" placeholder="Write a message…" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn primary" disabled={busy || !text.trim()} aria-label="Send message">
            <Send size={16} />
          </button>
        </form>
      )}
    </Card>
  );
}
