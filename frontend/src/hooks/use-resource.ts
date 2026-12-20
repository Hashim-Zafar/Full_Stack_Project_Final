import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorText } from "../api/client";

/** Loads one GET endpoint. Pass null to skip. Keeps old data while reloading the same path. */
export function useResource<T>(path: string | null) {
  const [state, setState] = useState<{ data: T | null; error: string; loading: boolean }>({
    data: null,
    error: "",
    loading: !!path,
  });
  const [revision, setRevision] = useState(0);
  const previous = useRef<string | null>(null);
  const reload = useCallback(() => setRevision((n) => n + 1), []);

  useEffect(() => {
    let live = true;
    if (!path) {
      setState({ data: null, error: "", loading: false });
      return;
    }
    const same = previous.current === path;
    previous.current = path;
    setState((old) => ({ data: same ? old.data : null, error: "", loading: true }));
    api<T>(path)
      .then((data) => live && setState({ data, error: "", loading: false }))
      .catch((e) => live && setState((old) => ({ data: same ? old.data : null, error: errorText(e), loading: false })));
    return () => {
      live = false;
    };
  }, [path, revision]);

  return { ...state, reload, setData: (data: T) => setState((s) => ({ ...s, data })) };
}
