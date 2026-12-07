'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function usePageSlice<T>(
  items: T[],
  pageSize = 10,
  resetKey = '',
): {
  pageItems: T[];
  page: number;
  setPage: (page: number) => void;
  pageSize: number;
  totalItems: number;
} {
  const [requestedPage, setPage] = useState(1);
  useEffect(() => setPage(1), [resetKey]);
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(items.length / pageSize)));
  return {
    pageItems: items.slice((page - 1) * pageSize, page * pageSize),
    page,
    setPage,
    pageSize,
    totalItems: items.length,
  };
}

export function ListPagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}): React.JSX.Element | null {
  const totalPages = Math.ceil(totalItems / pageSize);
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label="List pagination"
      className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs text-muted-foreground"
    >
      <span>
        {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalItems)} of{' '}
        {totalItems.toLocaleString()}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="grid size-8 place-items-center rounded-lg border bg-card transition hover:bg-muted disabled:opacity-40"
        >
          <ChevronLeft className="size-4" />
        </button>
        <span className="min-w-14 text-center">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className="grid size-8 place-items-center rounded-lg border bg-card transition hover:bg-muted disabled:opacity-40"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </nav>
  );
}
