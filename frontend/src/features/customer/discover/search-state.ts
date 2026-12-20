import { useEffect, useState } from "react";
import type { FamilyMember } from "../customer-types";
import { useLocation, useSearchParams } from "react-router-dom";
import type { City, SearchFilters } from "../../../types";
import { cityCenter } from "../../../constants/places";
import { karachiIso, localToDate } from "../../../utils/time";
import { MAX_SCHEDULE_AHEAD_DAYS } from "../../../constants/schedule";

const KEY = "haazir.search";

export const defaultFilters = (): SearchFilters => {
  const [latitude, longitude] = cityCenter("ISLAMABAD");
  return {
    serviceId: "",
    categoryId: "",
    search: "",
    city: "ISLAMABAD",
    latitude,
    longitude,
    address: "",
    anyTime: true,
    requestType: "IMMEDIATE",
    scheduledAt: "",
    durationMinutes: 60,
    maxDistanceKm: "",
    minRating: "",
    budget: "",
    onlineOnly: false,
    sort: "recommended",
  };
};

export function loadFilters(): SearchFilters {
  try {
    return { ...defaultFilters(), ...JSON.parse(sessionStorage.getItem(KEY) || "{}") };
  } catch {
    return defaultFilters();
  }
}

export const saveFilters = (f: SearchFilters) => sessionStorage.setItem(KEY, JSON.stringify(f));

/**
 * Filters live in session storage (so the booking wizard can reuse the chosen
 * place and time without putting addresses in URLs). ?serviceId= and ?city=
 * deep links from the home page seed them once.
 */
export function useSearchFilters() {
  const [params, setParams] = useSearchParams();
  const family = (useLocation().state as { family?: FamilyMember } | null)?.family;
  const [filters, setFilters] = useState<SearchFilters>(() => {
    const f = loadFilters();
    const service = params.get("serviceId");
    const city = params.get("city") as City | null;
    if (service !== null) f.serviceId = service;
    if (city && city !== f.city) {
      const [latitude, longitude] = cityCenter(city);
      Object.assign(f, { city, latitude, longitude, address: "", addressId: undefined });
    }
    if (family) Object.assign(f, { city: family.city, address: family.address, latitude: family.latitude, longitude: family.longitude, addressId: undefined });
    return f;
  });
  useEffect(() => {
    saveFilters(filters);
    if (params.has("serviceId") || params.has("city")) setParams({}, { replace: true, state: family ? { family } : null });
  }, [filters, params, setParams]);
  return { filters, setFilters, patch: (p: Partial<SearchFilters>) => setFilters((f) => ({ ...f, ...p })) };
}

export function scheduleError(f: Pick<SearchFilters, "requestType" | "scheduledAt">): string | null {
  if (f.requestType !== "SCHEDULED") return null;
  if (!f.scheduledAt) return "Pick a date and time.";
  const t = localToDate(f.scheduledAt).getTime();
  if (!Number.isFinite(t)) return "Pick a valid date and time.";
  if (t <= Date.now()) return "Choose a time in the future.";
  if (t > Date.now() + MAX_SCHEDULE_AHEAD_DAYS * 86400_000) return `Bookings can be up to ${MAX_SCHEDULE_AHEAD_DAYS} days ahead.`;
  return null;
}

/** Query string values for GET /providers or /recommendations/providers. */
export function discoveryQuery(f: SearchFilters) {
  const anyTime = f.anyTime || !!scheduleError(f);
  return {
    serviceId: f.serviceId || undefined,
    categoryId: !f.serviceId && f.categoryId ? f.categoryId : undefined,
    search: f.search.trim() || undefined,
    latitude: f.latitude,
    longitude: f.longitude,
    requestType: anyTime ? undefined : f.requestType,
    scheduledAt: !anyTime && f.requestType === "SCHEDULED" && f.scheduledAt ? karachiIso(f.scheduledAt) : undefined,
    durationMinutes: f.durationMinutes,
    maxDistanceKm: f.maxDistanceKm || undefined,
    minRating: f.minRating || undefined,
    budget: f.budget ? Math.round(Number(f.budget) * 100) : undefined,
    onlineOnly: f.onlineOnly || undefined,
    sort: f.sort,
  };
}
