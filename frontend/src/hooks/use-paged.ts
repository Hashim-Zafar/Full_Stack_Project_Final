import { useState } from "react";
import { qs } from "../api/client";
import type { Page } from "../types";
import { useResource } from "./use-resource";

/** Server-side pagination with filters. Changing a filter resets to page 1. */
export function usePaged<T, F extends Record<string, string | number | boolean | undefined>>(
  base: string,
  initialFilters: F,
  limit = 20,
) {
  const [page, setPage] = useState(1);
  const [filters, setFilterState] = useState<F>(initialFilters);
  const res = useResource<Page<T>>(base + qs({ ...filters, page, limit }));
  return {
    ...res,
    items: res.data?.items ?? [],
    total: res.data?.total ?? 0,
    page,
    limit,
    setPage,
    filters,
    setFilter: <K extends keyof F>(key: K, value: F[K]) => {
      setFilterState((f) => ({ ...f, [key]: value }));
      setPage(1);
    },
  };
}
