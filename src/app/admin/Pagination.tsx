
"use client";

type PaginationProps = {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage?: number;
  itemLabel?: string;
  onPageChange: (page: number) => void;
};

export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage = 5,
  itemLabel = "items",
  onPageChange,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const safeCurrentPage = Math.min(
    Math.max(currentPage, 1),
    Math.max(totalPages, 1)
  );

  const start =
    (safeCurrentPage - 1) * itemsPerPage + 1;

  const end = Math.min(
    safeCurrentPage * itemsPerPage,
    totalItems
  );

  return (
    <nav
      className="pf-pagination"
      aria-label={`${itemLabel} pages`}
    >
      <span className="pf-pagination-info">
        Showing {start}–{end} of {totalItems} {itemLabel}
      </span>

      <div className="pf-pagination-controls">
        <button
          type="button"
          className="pf-page-button"
          disabled={safeCurrentPage === 1}
          onClick={() => onPageChange(safeCurrentPage - 1)}
        >
          Previous
        </button>

        {Array.from(
          { length: Math.max(totalPages, 1) },
          (_, index) => index + 1
        ).map((page) => (
          <button
            key={page}
            type="button"
            className={`pf-page-button ${
              safeCurrentPage === page ? "is-current" : ""
            }`}
            aria-current={
              safeCurrentPage === page ? "page" : undefined
            }
            onClick={() => onPageChange(page)}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          className="pf-page-button"
          disabled={safeCurrentPage >= totalPages}
          onClick={() => onPageChange(safeCurrentPage + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}
