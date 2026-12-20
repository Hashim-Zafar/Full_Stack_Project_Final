/**
 * Thin fetch wrapper for the NestJS API. Only VITE_API_BASE_URL is read from the
 * environment; no secrets live in the frontend.
 */
const BASE = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:3000/api").replace(/\/$/, "");
const TOKEN_KEY = "haazir.accessToken";

export const getToken = () => sessionStorage.getItem(TOKEN_KEY);

export function setToken(value: string | null) {
  if (value) sessionStorage.setItem(TOKEN_KEY, value);
  else {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem("haazir.search");
    sessionStorage.removeItem("marketplace.accessToken");
    sessionStorage.removeItem("marketplace.searchLocation");
  }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

let onUnauthorized: (() => void) | null = null;
/** The auth provider registers a handler so an expired session signs the user out. */
export const setUnauthorizedHandler = (fn: (() => void) | null) => {
  onUnauthorized = fn;
};

export async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set("Authorization", "Bearer " + token);
  let res: Response;
  try {
    res = await fetch(BASE + path, { ...init, headers });
  } catch {
    throw new ApiError(0, "Cannot reach the Haazir server. Check your connection and try again.");
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const raw = data?.message;
    const message = Array.isArray(raw) ? raw.join(" · ") : raw || res.statusText || "Request failed";
    if (res.status === 401 && token) onUnauthorized?.();
    throw new ApiError(res.status, message);
  }
  return res;
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const form = body instanceof FormData;
  const res = await request(path, {
    method,
    headers: body === undefined || form ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : form ? (body as FormData) : JSON.stringify(body),
  });
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong. Please try again.";

export const isConflict = (e: unknown) => e instanceof ApiError && e.status === 409;

/** Builds a query string, skipping empty values. */
export function qs(values: Record<string, string | number | boolean | undefined | null>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(values)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? "?" + s : "";
}
