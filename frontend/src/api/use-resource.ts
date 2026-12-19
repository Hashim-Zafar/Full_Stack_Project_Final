import { useCallback, useEffect, useState, useRef } from "react";
import { api, errorText } from "./client";
export function useResource<T>(path: string | null) {
  const [state, setState] = useState<{
    data: T | null;
    error: string;
    loading: boolean;
  }>({ data: null, error: "", loading: !!path });
  const [revision, setRevision] = useState(0);
  const previousPath = useRef<string | null>(null);
  const reload = useCallback(() => setRevision((n) => n + 1), []);
  useEffect(() => {
    let active = true;
    if (!path) {
      setState({ data: null, error: "", loading: false });
      return;
    }
    const same = previousPath.current === path;
    previousPath.current = path;
    setState((old) => ({
      data: same ? old.data : null,
      error: "",
      loading: true,
    }));
    api<T>(path)
      .then((data) => {
        if (active) setState({ data, error: "", loading: false });
      })
      .catch((e) => {
        if (active)
          setState({ data: null, error: errorText(e), loading: false });
      });
    return () => {
      active = false;
    };
  }, [path, revision]);
  return { ...state, reload };
}
