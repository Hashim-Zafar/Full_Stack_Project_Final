import { useRef, useState } from "react";
import { api, ApiError, errorText } from "../api/client";

/**
 * Runs one mutation at a time with busy/error/success state. On a 409 the
 * onConflict callback lets the page reload stale data.
 */
export function useAction(opts: { onSuccess?: () => void; onConflict?: () => void } = {}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const lock = useRef(false);

  async function run<T = unknown>(
    path: string,
    method = "POST",
    body?: unknown,
    message = "",
  ): Promise<T | undefined> {
    if (lock.current) return undefined;
    lock.current = true;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const result = await api<T>(path, method, body);
      setSuccess(message);
      opts.onSuccess?.();
      return (result ?? (true as unknown)) as T;
    } catch (e) {
      setError(errorText(e));
      if (e instanceof ApiError && e.status === 409) opts.onConflict?.();
      return undefined;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return { busy, error, success, run, setError, clear: () => (setError(""), setSuccess("")) };
}
