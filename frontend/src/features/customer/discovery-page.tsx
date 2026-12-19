import { useState } from "react";
import { useLocation } from "react-router-dom";
import type { FamilyMember } from "./customer-types";
import { useFavorites } from "./shared/favorites-context";
import { MapPin, Search as SearchIcon } from "lucide-react";
import { useResource } from "../../api/use-resource";
import { query } from "../../api/client";
import type { Page, Provider, Service, Search } from "../../types/api";
import {
  Card,
  Empty,
  ErrorBox,
  Loading,
  Pagination,
} from "../../components/ui";
import { SavedLocation } from "../../components/saved-location";
import { TimingFields } from "./timing-fields";
import { ProviderCard } from "./provider-card";
import { searchQuery, useSearchState, validSearch } from "./search-state";
export function DiscoveryPage() {
  const { state, setState } = useSearchState();
  const location = useLocation();
  const family = (location.state as { family?: FamilyMember } | null)?.family;
  const favorites = useFavorites();
  const [draft, setDraft] = useState<Search>(
      family
        ? {
            ...state,
            city: family.city,
            latitude: family.latitude,
            longitude: family.longitude,
            address: family.address,
            addressId: undefined,
          }
        : state,
    ),
    [submitted, setSubmitted] = useState(!!state.serviceId && !family),
    [locationOpen, setLocationOpen] = useState(!state.serviceId || !!family),
    [distance, setDistance] = useState(10),
    [budget, setBudget] = useState(""),
    [rating, setRating] = useState(""),
    [online, setOnline] = useState(false),
    [page, setPage] = useState(1),
    [error, setError] = useState("");
  const services = useResource<Page<Service>>("/services?limit=100");
  const path =
    submitted && validSearch(state)
      ? "/recommendations/providers?" +
        query({
          ...searchQuery(state),
          maxDistanceKm: distance,
          budget: budget ? Math.round(Number(budget) * 100) : undefined,
          minRating: rating ? Number(rating) : undefined,
          onlineOnly: online || undefined,
          page,
        })
      : null;
  const providers = useResource<Page<Provider>>(path);
  function submit() {
    if (!validSearch(draft)) {
      setError(
        "Choose a service, valid location and a future appointment within 60 days.",
      );
      return;
    }
    setError("");
    setState(draft);
    setPage(1);
    setSubmitted(true);
    setLocationOpen(false);
    providers.reload();
  }
  return (
    <>
      <section className="search-hero">
        <div className="container">
          <h1>Find someone you trust</h1>
          <p>
            {family
              ? "Finding help for " + family.name
              : "Verified professionals in Islamabad and Rawalpindi."}
          </p>
          <div className="search-fields">
            <label>
              Service
              <select
                aria-label="Service"
                value={draft.serviceId}
                onChange={(e) =>
                  setDraft({ ...draft, serviceId: e.target.value })
                }
              >
                <option value="">Select a service</option>
                {services.data?.items.map((s) => (
                  <option value={s.id} key={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="stack location-field">
              <label>Help needed at (recipient’s location)</label>
              <button
                className="location-trigger"
                type="button"
                aria-expanded={locationOpen}
                onClick={() => setLocationOpen((v) => !v)}
              >
                <MapPin size={17} />
                <span>
                  {draft.address ||
                    (draft.city === "ISLAMABAD" ? "Islamabad" : "Rawalpindi")}
                </span>
                <small>{locationOpen ? "Close" : "Change"}</small>
              </button>
              {locationOpen && (
                <div className="light-panel">
                  <SavedLocation
                    value={draft}
                    onChange={(v) =>
                      setDraft({ ...draft, ...v, addressId: v.addressId })
                    }
                  />
                </div>
              )}
            </div>
            <TimingFields value={draft} onChange={setDraft} />
            <button className="btn lime" onClick={submit}>
              <SearchIcon size={18} /> Find providers
            </button>
          </div>
          <ErrorBox message={error || services.error} />
        </div>
      </section>
      <main className="container split filters">
        <Card>
          <h2>Filters</h2>
          <label>
            Maximum distance · {distance} km
            <input
              type="range"
              min={1}
              max={100}
              value={distance}
              onChange={(e) => {
                setDistance(Number(e.target.value));
                setPage(1);
              }}
            />
          </label>
          <label>
            Budget (PKR)
            <select
              value={budget}
              onChange={(e) => {
                setBudget(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Any budget</option>
              {[1000, 2000, 3000, 5000, 10000].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Minimum rating
            <select
              value={rating}
              onChange={(e) => {
                setRating(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Any rating</option>
              {[3, 4, 4.5, 5].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label className="row">
            <input
              type="checkbox"
              checked={online}
              onChange={(e) => {
                setOnline(e.target.checked);
                setPage(1);
              }}
            />{" "}
            Online now only
          </label>
          <button
            className="btn ghost"
            onClick={() => {
              setDistance(10);
              setRating("");
              setBudget("");
              setOnline(false);
              setPage(1);
            }}
          >
            Reset filters
          </button>
          <div className="soft">
            <b>How ranking works</b>
            <p>
              35% distance, 30% rating, 15% budget fit, 10% previous bookings,
              10% experience.
            </p>
          </div>
        </Card>
        <section className="stack">
          <h2>
            {providers.data
              ? providers.data.total + " verified providers available"
              : "Recommended providers"}
          </h2>
          <ErrorBox message={providers.error} retry={providers.reload} />
          <ErrorBox message={favorites.error} retry={favorites.reload} />
          {providers.loading ? (
            <Loading />
          ) : !submitted ? (
            <Empty title="Select a service to get started">
              Choose where help is needed and find nearby professionals.
            </Empty>
          ) : providers.data?.items.length ? (
            <>
              {providers.data.items.map((p) => (
                <ProviderCard
                  key={p.id}
                  provider={p}
                  search={state}
                  family={family}
                />
              ))}
              <Pagination
                page={page}
                total={providers.data.total}
                limit={providers.data.limit}
                onPage={setPage}
              />
            </>
          ) : (
            !providers.error && (
              <Empty title="No verified providers match">
                Try a wider radius or an alternative appointment time.
              </Empty>
            )
          )}
        </section>
      </main>
    </>
  );
}
