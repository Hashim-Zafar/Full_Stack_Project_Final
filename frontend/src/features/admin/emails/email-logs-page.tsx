import { useState } from "react";
import { Mail, RotateCcw } from "lucide-react";
import { usePaged } from "../../../hooks/use-paged";
import { useAction } from "../../../hooks/use-action";
import type { EmailLog, EmailStatus } from "../../../types";
import { Alert, AsyncBlock, Card, EmptyState, ErrorAlert, PageHeader, Pager, Tabs, ToneBadge, useToast } from "../../../components/ui";
import { dateTime, label } from "../../../utils/format";

const RETRY_WINDOW_MS = 23 * 3600_000;

/** Transactional email outbox: delivery status, attempts, sanitized errors and manual retry. */
export function EmailLogsPage() {
  const list = usePaged<EmailLog, { status?: EmailStatus }>("/admin/email-logs", { status: undefined }, 25);
  const toast = useToast();
  const action = useAction({ onSuccess: list.reload, onConflict: list.reload });
  const [retrying, setRetrying] = useState<string | null>(null);

  return (
    <div className="stack-lg">
      <PageHeader title="Email delivery" description="SENT means the email provider accepted the message, not proof it reached an inbox. Fictional .test recipients are skipped." />
      <Alert kind="info">Failed emails can be retried within 23 hours of creation (the provider’s de-duplication window).</Alert>
      <Tabs
        label="Email status"
        value={list.filters.status ?? "ALL"}
        onChange={(v) => list.setFilter("status", v === "ALL" ? undefined : (v as EmailStatus))}
        tabs={[
          { value: "ALL", label: "All" },
          { value: "FAILED", label: "Failed" },
          { value: "PENDING", label: "Pending" },
          { value: "SENT", label: "Sent" },
          { value: "SKIPPED", label: "Skipped" },
        ]}
      />
      <ErrorAlert message={action.error} />
      <Card flush>
        <AsyncBlock loading={list.loading} error={list.error} retry={list.reload} hasData={list.items.length > 0} empty={<EmptyState icon={Mail} title="No emails in this view" />}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Recipient</th>
                  <th>Status</th>
                  <th className="hide-mobile">Attempts</th>
                  <th className="hide-mobile">Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.items.map((e) => {
                  const canRetry = e.status === "FAILED" && Date.now() - new Date(e.createdAt).getTime() < RETRY_WINDOW_MS;
                  return (
                    <tr key={e.id}>
                      <td>
                        <strong className="small">{label(e.eventType)}</strong>
                        {e.lastError && <div className="muted tiny">{e.lastError}</div>}
                        {e.resendMessageId && <div className="muted tiny mono">id {e.resendMessageId}</div>}
                      </td>
                      <td className="small">{e.recipientEmail}</td>
                      <td>
                        <ToneBadge value={e.status} />
                        {e.sentAt && <div className="muted tiny">{dateTime(e.sentAt)}</div>}
                      </td>
                      <td className="hide-mobile num">{e.attemptCount}</td>
                      <td className="hide-mobile small nowrap">{dateTime(e.createdAt)}</td>
                      <td style={{ textAlign: "right" }}>
                        {e.status === "FAILED" && (
                          <button
                            className="btn ghost sm"
                            disabled={!canRetry || action.busy}
                            title={canRetry ? "Queue again" : "Outside the 23-hour retry window"}
                            onClick={async () => {
                              setRetrying(e.id);
                              if (await action.run(`/admin/email-logs/${e.id}/retry`, "POST")) toast("Email queued for retry.");
                              setRetrying(null);
                            }}
                          >
                            <RotateCcw size={14} /> {retrying === e.id ? "Retrying…" : "Retry"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
        </AsyncBlock>
      </Card>
    </div>
  );
}
