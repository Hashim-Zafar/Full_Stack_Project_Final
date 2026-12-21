import type { City } from "../../types";

type Properties = Record<string, unknown>;
const string = (p: Properties, k: string) => typeof p[k] === "string" ? (p[k] as string).trim() : "";

export function parseAddress(payload: unknown): { address: string; city?: City } {
  const p = (payload as { features?: { properties?: Properties }[] })?.features?.[0]?.properties;
  if (!p) throw new Error("No address found");
  const cityParts = ["city", "county", "district", "state", "name"].map((k) => string(p, k).toLowerCase());
  const city = ["islamabad", "rawalpindi"].find((name) => cityParts.some((part) => part === name || part.startsWith(name + " ")))?.toUpperCase() as City | undefined;
  const street = [string(p, "housenumber"), string(p, "street")].filter(Boolean).join(" ");
  const parts = [string(p, "name"), street, string(p, "locality"), string(p, "district"), string(p, "city"), string(p, "county"), string(p, "state"), string(p, "postcode")];
  const address = [...new Set(parts.filter(Boolean))].join(", ");
  if (!address) throw new Error("No address found");
  return { address, city };
}

/** Demo-friendly Photon reverse geocoding, called only after an explicit location click. */
export async function reverseGeocode(latitude: number, longitude: number) {
  const url = new URL(import.meta.env.VITE_REVERSE_GEOCODER_URL || "https://photon.komoot.io/reverse");
  url.searchParams.set("lat", String(latitude));
  url.searchParams.set("lon", String(longitude));
  url.searchParams.set("limit", "1");
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, { signal: controller.signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error("Address lookup unavailable");
    return parseAddress(await response.json());
  } finally {
    window.clearTimeout(timeout);
  }
}
