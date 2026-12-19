import { useEffect, useState } from "react";
import { api, errorText } from "./client";
import type { Page } from "../types/api";
export function useCollection<T>(path: string) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const first = await api<Page<T>>(path + "?limit=100&page=1");
        const rows = [...first.items];
        for (
          let page = 2;
          page <= Math.ceil(first.total / first.limit) && active;
          page++
        ) {
          const next = await api<Page<T>>(path + "?limit=100&page=" + page);
          rows.push(...next.items);
        }
        if (active) setData(rows);
      } catch (err) {
        if (active) setError(errorText(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [path, revision]);
  return { data, loading, error, reload: () => setRevision((n) => n + 1) };
}
