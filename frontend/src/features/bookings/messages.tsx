import { useState, type FormEvent } from "react";
import { api, errorText } from "../../api/client";
import { useResource } from "../../api/use-resource";
import { useAuth } from "../auth/auth-context";
import type { Message, Page } from "../../types/api";
import { Card, ErrorBox, Loading, Pagination } from "../../components/ui";
import { date } from "../../utils/format";
export function Messages({ id, closed }: { id: string; closed: boolean }) {
  const [content, setContent] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [page, setPage] = useState(1);
  const { user } = useAuth(),
    path = "/requests/" + id + "/messages",
    messages = useResource<Page<Message>>(path + "?limit=20&page=" + page);
  async function send(e: FormEvent) {
    e.preventDefault();
    if (!content.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await api(path, "POST", { content: content.trim() });
      setContent("");
      setPage(Math.ceil(((messages.data?.total || 0) + 1) / 20));
      messages.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <div className="row spread">
        <h2>Messages</h2>
        <button className="btn ghost" onClick={messages.reload}>
          Refresh
        </button>
      </div>
      <ErrorBox
        message={messages.error || error}
        retry={messages.error ? messages.reload : undefined}
      />
      {messages.loading ? (
        <Loading />
      ) : (
        <div className="chat">
          {messages.data?.items.map((m) => (
            <div
              className={"bubble " + (m.senderId === user?.id ? "mine" : "")}
              key={m.id}
            >
              <b>{m.senderName || "Participant"}</b>
              <p>{m.content}</p>
              <small>{date(m.createdAt)}</small>
            </div>
          ))}
          {!messages.data?.items.length && (
            <p className="muted">No messages yet.</p>
          )}
        </div>
      )}
      {messages.data && messages.data.total > 20 && (
        <Pagination
          page={page}
          total={messages.data.total}
          limit={20}
          onPage={setPage}
        />
      )}
      {!closed && (
        <form className="row" onSubmit={send}>
          <input
            aria-label="Your message"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={2000}
            placeholder="Write a message"
            required
          />
          <button disabled={busy || !content.trim()} className="btn lime">
            Send
          </button>
        </form>
      )}
    </Card>
  );
}
