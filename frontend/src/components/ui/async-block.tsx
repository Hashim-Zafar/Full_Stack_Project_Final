import type { ReactNode } from "react";
import { ErrorAlert } from "./feedback";
import { Skeleton } from "./loading";

/**
 * Standard loading / error / empty handling around a fetched block.
 * Shows stale content while reloading so the page does not jump.
 */
export function AsyncBlock({
  loading,
  error,
  retry,
  hasData,
  empty,
  rows = 3,
  children,
}: {
  loading: boolean;
  error: string;
  retry?: () => void;
  hasData: boolean;
  empty?: ReactNode;
  rows?: number;
  children: ReactNode;
}) {
  if (error && !hasData) return <ErrorAlert message={error} retry={retry} />;
  if (loading && !hasData) return <Skeleton rows={rows} />;
  if (!hasData) return <>{empty}</>;
  return (
    <>
      {error && <ErrorAlert message={error} retry={retry} />}
      {children}
    </>
  );
}
