import { useLocation, useSearchParams } from "react-router-dom";
import type { Search, Location } from "../../types/api";
import { karachiIso } from "../../utils/format";
export const defaultSearch: Search = {
  serviceId: "",
  city: "ISLAMABAD",
  latitude: 33.69,
  longitude: 73.04,
  address: "",
  requestType: "IMMEDIATE",
  scheduledAt: "",
  durationMinutes: 60,
};
export function useSearchState() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  let saved: Partial<Location> = {};
  try {
    saved = JSON.parse(
      sessionStorage.getItem("marketplace.searchLocation") || "{}",
    );
  } catch {
    /* use default location */
  }
  const state: Search = {
    ...defaultSearch,
    ...saved,
    serviceId: params.get("serviceId") || "",
    requestType:
      params.get("requestType") === "SCHEDULED" ? "SCHEDULED" : "IMMEDIATE",
    scheduledAt: params.get("scheduledAt") || "",
    durationMinutes: Number(params.get("durationMinutes") || 60),
  };
  return {
    state,
    params,
    setState: (s: Search) => {
      const { city, latitude, longitude, address, addressId } = s;
      sessionStorage.setItem(
        "marketplace.searchLocation",
        JSON.stringify({ city, latitude, longitude, address, addressId }),
      );
      setParams(serialize(s), { replace: true, state: location.state });
    },
  };
}
export function serialize(s: Search) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({
    serviceId: s.serviceId,
    requestType: s.requestType,
    scheduledAt: s.scheduledAt,
    durationMinutes: s.durationMinutes,
  }))
    if (v !== undefined && v !== "") p.set(k, String(v));
  return p;
}
export function searchQuery(s: Search) {
  return {
    serviceId: s.serviceId,
    city: s.city,
    latitude: s.latitude,
    longitude: s.longitude,
    requestType: s.requestType,
    durationMinutes: s.durationMinutes,
    scheduledAt:
      s.requestType === "SCHEDULED" && s.scheduledAt
        ? karachiIso(s.scheduledAt)
        : undefined,
  };
}
export function validSearch(s: Search) {
  return (
    !!s.serviceId &&
    Number.isFinite(s.latitude) &&
    Number.isFinite(s.longitude) &&
    Math.abs(s.latitude) <= 90 &&
    Math.abs(s.longitude) <= 180 &&
    s.durationMinutes >= 15 &&
    s.durationMinutes <= 480 &&
    (s.requestType === "IMMEDIATE" ||
      (!!s.scheduledAt &&
        Number.isFinite(new Date(s.scheduledAt + "+05:00").getTime()) &&
        new Date(s.scheduledAt + "+05:00").getTime() > Date.now() &&
        new Date(s.scheduledAt + "+05:00").getTime() <=
          Date.now() + 60 * 86400000))
  );
}
