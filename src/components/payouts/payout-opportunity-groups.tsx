'use client';

import { ArrowUpRight, ChevronLeft, ChevronRight, Layers3 } from 'lucide-react';

export type PayoutGroupRow = Readonly<{
  id: string;
  title: string;
  itemCount: number;
  participantCount: number;
  pendingCount: number;
  approvedCount: number;
  amountMinorUnits: number;
}>;

const money = (value: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(value / 100);

export function PayoutOpportunityGroups({
  title,
  itemLabel,
  participantLabel,
  amountLabel,
  pendingLabel = 'Needs review',
  rows,
  page,
  totalPages,
  totalItems,
  loading,
  onPageChange,
  onOpen,
}: {
  title: string;
  itemLabel: string;
  participantLabel: string;
  amountLabel: string;
  pendingLabel?: string;
  rows: PayoutGroupRow[];
  page: number;
  totalPages: number;
  totalItems: number;
  loading: boolean;
  onPageChange: (page: number) => void;
  onOpen: (row: PayoutGroupRow) => void;
}): React.JSX.Element {
  return (
    <section className="app-surface overflow-hidden rounded-2xl border">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <Layers3 aria-hidden="true" className="size-4 text-brand" />
          <h3 className="text-sm font-semibold">{title} by opportunity</h3>
        </div>
        <span className="text-xs text-muted-foreground">
          {loading ? 'Loading…' : `${totalItems} opportunities`}
        </span>
      </div>
      {loading ? (
        <p className="p-10 text-center text-xs text-muted-foreground">Loading opportunities…</p>
      ) : rows.length === 0 ? (
        <p className="p-10 text-center text-xs text-muted-foreground">
          No opportunities match this view.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/30 text-muted-foreground">
              <tr>
                {[
                  'Opportunity',
                  itemLabel,
                  participantLabel,
                  pendingLabel,
                  'Approved',
                  amountLabel,
                  '',
                ].map((label, index) => (
                  <th
                    key={`${label}-${index}`}
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-semibold"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-muted/20">
                  <td className="max-w-64 px-4 py-3 font-semibold">{row.title}</td>
                  <td className="px-4 py-3 tabular-nums">{row.itemCount}</td>
                  <td className="px-4 py-3 tabular-nums">{row.participantCount}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {row.pendingCount > 0 ? (
                      <span className="rounded-full bg-amber-100 px-2 py-1 font-semibold text-amber-800">
                        {row.pendingCount} {pendingLabel.toLowerCase()}
                      </span>
                    ) : (
                      '0'
                    )}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{row.approvedCount}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums">
                    {money(row.amountMinorUnits)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onOpen(row)}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand/25 bg-brand/5 px-2.5 py-1.5 font-semibold text-brand hover:bg-brand/10"
                    >
                      Open <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center justify-between border-t px-4 py-3 text-xs text-muted-foreground">
        <span>{loading ? 'Loading…' : `${totalItems} opportunities`}</span>
        {totalPages > 1 ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous opportunities"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="grid size-8 place-items-center rounded-lg border disabled:opacity-40"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="tabular-nums">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              aria-label="Next opportunities"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="grid size-8 place-items-center rounded-lg border disabled:opacity-40"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
