export function Skeleton({ rows = 3, height = 64 }: { rows?: number; height?: number }) {
  return (
    <div className="skeleton" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} style={{ height }} />
      ))}
    </div>
  );
}

export const Spinner = () => <span className="spinner" aria-hidden="true" />;

export function PageLoader() {
  return (
    <div className="page">
      <Skeleton rows={4} height={88} />
    </div>
  );
}
