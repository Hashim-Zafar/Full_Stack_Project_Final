import { useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import { FavoriteButton } from "./shared/favorite-button";
import { useFavorites } from "./shared/favorites-context";
import type { FamilyMember } from "./customer-types";
import { useResource } from "../../api/use-resource";
import {
  Card,
  Avatar,
  Verified,
  ErrorBox,
  Loading,
  Empty,
  Pagination,
} from "../../components/ui";
import type { Provider, Review, Page } from "../../types/api";
import { money, date, label } from "../../utils/format";
import { useSearchState, serialize } from "./search-state";
export function ProfilePage() {
  const location = useLocation();
  const family = (location.state as { family?: FamilyMember } | null)?.family;
  const favorites = useFavorites();
  const { id } = useParams(),
    { state } = useSearchState(),
    [selected, setSelected] = useState(state.serviceId),
    [page, setPage] = useState(1);
  const profile = useResource<Provider>("/providers/" + id),
    reviews = useResource<Page<Review>>(
      "/providers/" + id + "/reviews?page=" + page,
    );
  if (profile.loading)
    return (
      <main className="container">
        <Loading />
      </main>
    );
  if (!profile.data)
    return (
      <main className="container">
        <ErrorBox message={profile.error} retry={profile.reload} />
      </main>
    );
  const p = profile.data,
    o = p.offerings.find((x) => x.serviceId === selected) || p.offerings[0];
  return (
    <main className="container stack">
      <Link to={"/discover?" + serialize(state)} state={{ family }}>
        ← Back to results
      </Link>
      <div className="split">
        <div className="stack">
          <section className="dark-card">
            <div className="row wrap">
              <Avatar name={p.name} large />
              <div>
                <Verified />
                <h1>{p.businessName || p.name}</h1>
                <p>
                  {p.experienceYears} years experience ·{" "}
                  {p.city ? label(p.city) : "City unspecified"} ·{" "}
                  {p.isOnline ? "Online" : "Offline"}
                </p>
                <p>
                  ★ {p.rating ?? "Not yet rated"} · {p.reviewCount} reviews ·{" "}
                  {p.completedJobs ?? 0} completed jobs
                </p>
              </div>
            </div>
          </section>
          <Card>
            <h2>About</h2>
            <p>{p.description || "No professional description supplied."}</p>
            <p className="muted">Service radius: {p.serviceRadiusKm} km</p>
          </Card>
          <Card>
            <h2>Services and prices</h2>
            {p.offerings.map((o) => (
              <div className="row spread line" key={o.id}>
                <div>
                  <b>{o.name}</b>
                  <p className="muted">
                    {o.minPrice !== null
                      ? money(o.minPrice) +
                        (o.maxPrice !== null ? " – " + money(o.maxPrice) : "")
                      : "Quoted after inspection"}
                  </p>
                </div>
                <span>{money(o.inspectionFee)} inspection</span>
              </div>
            ))}
          </Card>
          <Card>
            <h2>Availability</h2>
            <p>
              {p.isOnline
                ? "Currently online for immediate jobs."
                : "Currently offline."}{" "}
              Scheduled availability is checked when you search for a particular
              date and time.
            </p>
          </Card>
          <Card>
            <h2>Customer reviews</h2>
            <ErrorBox message={reviews.error} retry={reviews.reload} />
            {reviews.loading ? (
              <Loading />
            ) : reviews.data?.items.length ? (
              reviews.data.items.map((r) => (
                <div className="line stack" key={r.id}>
                  <div className="row spread">
                    <b>{r.reviewerFirstName}</b>
                    <span>{"★".repeat(r.rating)}</span>
                  </div>
                  <small className="muted">{date(r.createdAt)}</small>
                  <p>{r.comment || "No comment"}</p>
                </div>
              ))
            ) : (
              <Empty title="No reviews yet" />
            )}
            {reviews.data && reviews.data.total > reviews.data.limit && (
              <Pagination
                page={page}
                total={reviews.data.total}
                limit={reviews.data.limit}
                onPage={setPage}
              />
            )}
          </Card>
        </div>
        <aside className="stack sticky">
          <Card className="outlined">
            <FavoriteButton id={p.id} text />
            <ErrorBox message={favorites.error} retry={favorites.reload} />
            <h2>Book {p.name.split(" ")[0]}</h2>
            <label>
              Service
              <select
                value={o?.serviceId || ""}
                onChange={(e) => setSelected(e.target.value)}
              >
                {p.offerings.map((o) => (
                  <option key={o.id} value={o.serviceId}>
                    {o.name} · {money(o.inspectionFee)}
                  </option>
                ))}
              </select>
            </label>
            {o && (
              <>
                <div className="soft row spread">
                  <span>Inspection fee</span>
                  <strong>{money(o.inspectionFee)}</strong>
                </div>
                <p className="muted">
                  Final costs are quoted after inspection. You approve before
                  work starts.
                </p>
                <Link
                  className="btn lime full"
                  state={{ family }}
                  to={
                    "/book/" +
                    id +
                    "?" +
                    serialize({ ...state, serviceId: o.serviceId })
                  }
                >
                  Request service
                </Link>
              </>
            )}
          </Card>
        </aside>
      </div>
    </main>
  );
}
