import { Link, useParams } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import { useResource } from "../../../hooks/use-resource";
import { Card, ErrorAlert, Skeleton } from "../../../components/ui";
import type { RebookDraft } from "../customer-types";
export function RebookPage() {
  const { id } = useParams();
  const resource = useResource<RebookDraft>("/customer/rebook/" + id);
  const r = resource.data;
  return (
    <main className="page narrow customer-page stack">
      <Link to={"/bookings/" + id}>← Original booking</Link>
      <Card>
        <div className="row">
          <span className="service-icon">
            <RotateCcw size={23} />
          </span>
          <h1>Book again</h1>
        </div>
        <ErrorAlert message={resource.error} retry={resource.reload} />
        {resource.loading ? (
          <Skeleton />
        ) : (
          r && (
            <>
              <h2>
                {r.provider?.offerings.find(
                  (o) => o.serviceId === r.draft.serviceId,
                )?.name || "Previous service"}
              </h2>
              <p>
                Review the recipient, address and problem, then choose a new
                appointment. Previous prices and dates will not carry over.
              </p>
              {r.recipientNeedsReview && (
                <div className="soft">
                  The original family profile has been archived. Confirm the
                  recipient details again before booking.
                </div>
              )}
              {r.providerAvailable ? (
                <Link
                  className="btn primary"
                  to={
                    "/book/" +
                    r.draft.providerId +
                    "?serviceId=" +
                    r.draft.serviceId
                  }
                  state={{ rebook: r }}
                >
                  Review booking
                </Link>
              ) : (
                <>
                  <p className="muted">
                    The previous provider no longer lists this service. Find
                    another available provider.
                  </p>
                  <Link
                    className="btn primary"
                    to={"/discover?serviceId=" + r.draft.serviceId}
                  >
                    Find another provider
                  </Link>
                </>
              )}
            </>
          )
        )}
      </Card>
    </main>
  );
}
