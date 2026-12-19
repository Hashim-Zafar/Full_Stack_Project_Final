const base = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:3000/api"
).replace(/\/$/, "");
const key = "marketplace.accessToken";
export const token = () => sessionStorage.getItem(key);
export function setToken(value: string | null) {
  if (value) sessionStorage.setItem(key, value);
  else {
    sessionStorage.removeItem(key);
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
export async function request(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (token()) headers.set("Authorization", "Bearer " + token());
  const res = await fetch(base + path, { ...init, headers });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      Array.isArray(data?.message)
        ? data.message.join(" · ")
        : data?.message || res.statusText,
    );
  }
  return res;
}
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const form = body instanceof FormData;
  const res = await request(path, {
    method,
    headers:
      body === undefined || form ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
  });
  return res.status === 204 ? (undefined as T) : res.json();
}
export const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong. Please try again.";
export function query(
  values: Record<string, string | number | boolean | undefined>,
) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(values))
    if (v !== undefined && v !== "") p.set(k, String(v));
  return p.toString();
}
