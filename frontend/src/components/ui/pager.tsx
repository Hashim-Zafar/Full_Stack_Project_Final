export function Pager({ page, total, limit, onPage }: { page: number; total: number; limit: number; onPage: (n: number) => void }) {
  if (total <= limit && page === 1) return null;
  const from = total ? (page - 1) * limit + 1 : 0;
  return (
    <div className="pager">
      <span>
        {from}–{Math.min(page * limit, total)} of {total}
      </span>
      <div className="row">
        <button className="btn ghost sm" disabled={page === 1} onClick={() => onPage(page - 1)}>
          Previous
        </button>
        <button className="btn ghost sm" disabled={page * limit >= total} onClick={() => onPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}
