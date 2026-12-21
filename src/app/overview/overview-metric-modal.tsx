'use client';

import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import type { AdminDateRange } from '@/lib/date-range';
import {
  getOverviewBreakdown,
  exportOverviewBreakdown,
  getUninvestedMemberBalances,
  type OverviewBreakdown,
  type UninvestedMemberBalance,
} from '@/lib/services/member-operations-service';

const money = (minor: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(minor / 100);

type BalancePage = Awaited<ReturnType<typeof getUninvestedMemberBalances>>;

export function OverviewMetricModal({
  metric,
  range,
  onClose,
}: {
  metric: { key: string; title: string; rawValue: number; description: string };
  range: AdminDateRange;
  onClose: () => void;
}): React.JSX.Element {
  const [page, setPage] = useState(1);
  const [details, setDetails] = useState<OverviewBreakdown | null>(null);
  const [balances, setBalances] = useState<BalancePage | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const isBalance = metric.key === 'uninvested';

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const request = isBalance
      ? getUninvestedMemberBalances({ page, limit: 20 })
      : getOverviewBreakdown(metric.key, range, page);
    void request
      .then((result) => {
        if (!active) return;
        if (isBalance) setBalances(result as BalancePage);
        else setDetails(result as OverviewBreakdown);
      })
      .catch((cause: unknown) => {
        if (active)
          setError(cause instanceof Error ? cause.message : 'Could not load the breakdown.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isBalance, metric.key, page, range]);

  const total = isBalance ? balances?.totalBalanceMinorUnits : details?.totalMinorUnits;
  const count = isBalance ? balances?.pagination.totalItems : details?.totalItems;
  const totalPages = isBalance ? balances?.pagination.totalPages : details?.pagination.totalPages;
  const isCount = metric.key === 'members';
  const display = (amount: number) => (isCount ? amount.toLocaleString('en-NG') : money(amount));

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="metric-breakdown-title"
        className="flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-2xl border bg-background shadow-2xl sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b p-5 sm:p-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              Figure breakdown
            </p>
            <h2 id="metric-breakdown-title" className="mt-1 text-xl font-semibold">
              {metric.title}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">{metric.description}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => {
                setExporting(true);
                void exportOverviewBreakdown(metric.key, range)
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
              className="grid size-10 place-items-center rounded-xl border hover:bg-muted"
            >
              <X className="size-5" />
            </button>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <Summary label="Dashboard figure" value={display(metric.rawValue)} />
            <Summary label="Breakdown total" value={total == null ? 'Loading…' : display(total)} />
            <Summary
              label="Records"
              value={count == null ? 'Loading…' : count.toLocaleString('en-NG')}
            />
          </div>
          {total != null && total !== metric.rawValue ? (
            <p
              role="status"
              className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
            >
              The figure changed since the overview loaded. Refresh the overview to compare the same
              snapshot.
            </p>
          ) : null}
          {isBalance ? (
            <p className="mt-4 text-xs text-muted-foreground">
              Current available balances are shown across all dates and may include tagged internal
              credits.
            </p>
          ) : (
            <>
              <p className="mt-4 text-xs text-muted-foreground">
                The selected overview period applies. Settled wallet movements use their approval or
                credit date; older records fall back to their creation date.
              </p>
              {details?.sources.length ? (
                <div className="mt-4 overflow-x-auto rounded-xl border">
                  <table className="w-full min-w-[440px] text-left text-xs">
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
                          <td className="p-3 text-right tabular-nums">{source.count}</td>
                          <td className="p-3 text-right font-semibold tabular-nums">
                            {display(source.amountMinorUnits)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </>
          )}
          <h3 className="mt-6 text-sm font-semibold">Underlying records</h3>
          {error ? (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {error}
            </p>
          ) : null}
          {loading ? (
            <p role="status" className="mt-3 text-sm text-muted-foreground">
              Loading records…
            </p>
          ) : null}
          {!loading && !error ? (
            <div className="mt-3 overflow-x-auto rounded-xl border">
              {isBalance ? (
                <BalanceTable rows={balances?.items ?? []} />
              ) : (
                <RecordTable rows={details?.items ?? []} isCount={isCount} />
              )}
            </div>
          ) : null}
        </div>
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t p-4 text-xs sm:px-6">
          <span>
            Page {page} of {totalPages ?? 1}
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
              disabled={page >= (totalPages ?? 1) || loading}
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

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-muted/40 p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function RecordTable({ rows, isCount }: { rows: OverviewBreakdown['items']; isCount: boolean }) {
  return (
    <table className="w-full min-w-[800px] text-left text-xs">
      <thead className="bg-muted/50">
        <tr>
          <th className="p-3">Date</th>
          <th className="p-3">Source</th>
          <th className="p-3">Member</th>
          <th className="p-3">Opportunity / reference</th>
          <th className="p-3 text-right">Value</th>
        </tr>
      </thead>
      <tbody>
        {rows.length ? (
          rows.map((row) => (
            <tr key={`${row.source}:${row._id}`} className="border-t">
              <td className="whitespace-nowrap p-3">
                {new Date(row.occurredAt).toLocaleDateString('en-NG', { timeZone: 'Africa/Lagos' })}
              </td>
              <td className="p-3">{row.source}</td>
              <td className="p-3">
                <span className="font-medium">{row.memberName}</span>
                <br />
                <span className="text-muted-foreground">{row.memberEmail}</span>
              </td>
              <td className="p-3">
                <span>{row.opportunityTitle ?? '—'}</span>
                <br />
                <span className="break-all text-muted-foreground">{row.reference}</span>
              </td>
              <td className="p-3 text-right font-semibold tabular-nums">
                {isCount ? row.amountMinorUnits : money(row.amountMinorUnits)}
              </td>
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={5} className="p-5 text-center text-muted-foreground">
              No records in this period.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}

function BalanceTable({
  rows,
}: {
  rows: UninvestedMemberBalance[] | ReadonlyArray<UninvestedMemberBalance>;
}) {
  return (
    <table className="w-full min-w-[620px] text-left text-xs">
      <thead className="bg-muted/50">
        <tr>
          <th className="p-3">Member</th>
          <th className="p-3 text-right">Deposit balance</th>
          <th className="p-3 text-right">Earnings balance</th>
          <th className="p-3 text-right">Available total</th>
        </tr>
      </thead>
      <tbody>
        {rows.length ? (
          rows.map((row) => (
            <tr key={row._id} className="border-t">
              <td className="p-3">
                <span className="font-medium">{row.name}</span>
                <br />
                <span className="text-muted-foreground">{row.email}</span>
              </td>
              <td className="p-3 text-right tabular-nums">{money(row.depositBalanceMinorUnits)}</td>
              <td className="p-3 text-right tabular-nums">
                {money(row.earningsBalanceMinorUnits)}
              </td>
              <td className="p-3 text-right font-semibold tabular-nums">
                {money(row.uninvestedBalanceMinorUnits)}
              </td>
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={4} className="p-5 text-center text-muted-foreground">
              No available balances.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
