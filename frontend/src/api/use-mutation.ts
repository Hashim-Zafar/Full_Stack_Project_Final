import { useState, useRef } from "react";
import { api, errorText } from "./client";
export function useMutation(onSuccess?: () => void) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  const lock = useRef(false);
  async function run(
    path: string,
    method = "POST",
    body?: unknown,
    message = "Changes saved.",
  ) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await api(path, method, body);
      setSuccess(message);
      onSuccess?.();
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, error, success, run };
}
