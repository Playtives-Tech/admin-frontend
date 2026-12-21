'use client';

import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import {
  wealthCollectiveService,
  type WealthCollectiveBreakdown,
  type WealthCollectivePeriod,
} from '@/lib/services/wealth-collective-service';

const money = (minor: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(minor / 100);

export function CollectiveMetricModal({
  metric,
  period,
  onClose,
}: {
  metric: { key: string; label: string; value: number };
  period: WealthCollectivePeriod;
  onClose: () => void;
}): React.JSX.Element {
  const [page, setPage] = useState(1);
  const [details, setDetails] = useState<WealthCollectiveBreakdown | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', keyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', keyDown);
    };
  }, [onClose]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    void wealthCollectiveService
      .overviewBreakdown(metric.key, period, page)
      .then((result) => {
        if (active) setDetails(result);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load breakdown.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [metric.key, period, page]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="collective-breakdown-title"
        className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl border bg-background shadow-2xl sm:rounded-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              Wealth Collective breakdown
            </p>
            <h2 id="collective-breakdown-title" className="mt-1 text-xl font-semibold">
              {metric.label}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => {
                setExporting(true);
                void wealthCollectiveService
                  .exportOverviewBreakdown(metric.key, period)
                  .catch((cause: unknown) =>
                    setError(cause instanceof Error ? cause.message : 'Could not export CSV.'),
                  )
                  .finally(() => setExporting(false));
              }}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-brand/30 bg-brand/5 px-3 text-xs font-semibold text-brand hover:bg-brand/10 disabled:opacity-50"
            >
              <Download className="size-4" /> {exporting ? 'Exporting…' : 'Export all CSV'}
            </button>
            <button
              type="button"
              aria-label="Close breakdown"
              onClick={onClose}
              className="grid size-10 place-items-center rounded-xl border"
            >
              <X className="size-5" />
            </button>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ['Dashboard figure', money(metric.value)],
              ['Breakdown total', details ? money(details.totalMinorUnits) : 'Loading…'],
              ['Records', details ? details.totalItems.toLocaleString('en-NG') : 'Loading…'],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-xl bg-muted/40 p-4">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-1 break-words text-lg font-semibold tabular-nums">{value}</p>
              </div>
            ))}
          </div>
          {details && details.totalMinorUnits !== metric.value && (
            <p
              role="status"
              className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
            >
              The figure changed since the page loaded. Refresh the page to compare the same
              snapshot.
            </p>
          )}
          {error && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {error}
            </p>
          )}
          {details?.sources.length ? (
            <div className="mt-4 overflow-x-auto rounded-xl border">
              <table className="w-full min-w-[420px] text-left text-xs">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="p-3">Source</th>
                    <th className="p-3 text-right">Records</th>
                    <th className="p-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {details.sources.map((source) => (
                    <tr key={source._id} className="border-t">
                      <td className="p-3">{source._id}</td>
                      <td className="p-3 text-right">{source.count}</td>
                      <td className="p-3 text-right font-semibold tabular-nums">
                        {money(source.amountMinorUnits)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          <h3 className="mt-6 text-sm font-semibold">Underlying records</h3>
          {loading ? (
            <p className="mt-3 text-xs text-muted-foreground">Loading records…</p>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-xl border">
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Source</th>
                    <th className="p-3">Member</th>
                    <th className="p-3">Reference</th>
                    <th className="p-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {details?.items.length ? (
                    details.items.map((row) => (
                      <tr key={`${row.source}:${row._id}`} className="border-t">
                        <td className="whitespace-nowrap p-3">
                          {row.occurredAt
                            ? new Date(row.occurredAt).toLocaleDateString('en-NG', {
                                timeZone: 'Africa/Lagos',
                              })
                            : '—'}
                        </td>
                        <td className="p-3">{row.source}</td>
                        <td className="p-3">
                          <span className="font-medium">{row.memberName}</span>
                          <br />
                          <span className="text-muted-foreground">{row.memberEmail}</span>
                        </td>
                        <td className="break-all p-3 text-muted-foreground">{row.reference}</td>
                        <td className="p-3 text-right font-semibold tabular-nums">
                          {money(row.amountMinorUnits)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-5 text-center text-muted-foreground">
                        No records.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <footer className="flex items-center justify-between border-t p-4 text-xs">
          <span>
            Page {page} of {details?.totalPages ?? 1}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage(page - 1)}
              className="rounded-lg border px-3 py-2 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= (details?.totalPages ?? 1) || loading}
              onClick={() => setPage(page + 1)}
              className="rounded-lg border px-3 py-2 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
