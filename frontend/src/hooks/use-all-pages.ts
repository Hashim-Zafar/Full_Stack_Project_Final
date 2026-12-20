import { useEffect, useState } from "react";
import { api, errorText } from "../api/client";
import type { Page } from "../types";

/** Loads every page of a small collection (catalog, offerings, staff). */
export function useAllPages<T>(path: string | null) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(!!path);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!path) {
      setLoading(false);
      return;
    }
    let live = true;
    const sep = path.includes("?") ? "&" : "?";
    (async () => {
      setLoading(true);
      setError("");
      try {
        const first = await api<Page<T>>(`${path}${sep}limit=100&page=1`);
        const rows = [...first.items];
        const pages = Math.ceil(first.total / first.limit);
        for (let p = 2; p <= pages && live; p++)
          rows.push(...(await api<Page<T>>(`${path}${sep}limit=100&page=${p}`)).items);
        if (live) setData(rows);
      } catch (e) {
        if (live) setError(errorText(e));
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [path, revision]);

  return { data, loading, error, reload: () => setRevision((n) => n + 1) };
}
