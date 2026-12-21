'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  UsersRound,
  X,
} from 'lucide-react';
import {
  payoutService,
  type UpcomingOpportunity,
  type UpcomingPayout,
} from '@/lib/services/payout-service';

const money = (value: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(value / 100);
const date = (value: string) =>
  new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' }).format(
    new Date(value),
  );

function Pages({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <button
        type="button"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="grid size-8 place-items-center rounded-lg border bg-background disabled:opacity-40"
      >
        <ChevronLeft className="size-4" />
      </button>
      <span className="tabular-nums">
        {page} / {totalPages}
      </span>
      <button
        type="button"
        aria-label="Next page"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className="grid size-8 place-items-center rounded-lg border bg-background disabled:opacity-40"
      >
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}

export function UpcomingOpportunityPanel(): React.JSX.Element {
  const [page, setPage] = useState(1);
  const [groups, setGroups] = useState<UpcomingOpportunity[]>([]);
  const [totalGroups, setTotalGroups] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadedPage, setLoadedPage] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<UpcomingOpportunity | null>(null);
  const [detailPage, setDetailPage] = useState(1);
  const [ownerships, setOwnerships] = useState<UpcomingPayout[]>([]);
  const [detailTotal, setDetailTotal] = useState(0);
  const [detailPages, setDetailPages] = useState(1);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [loadedDetailKey, setLoadedDetailKey] = useState<string | null>(null);
  const [detailError, setDetailError] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const groupReady = !loading && loadedPage === page;
  const detailKey = selected ? `${selected.opportunityId}:${detailPage}` : null;
  const detailReady = !loadingDetail && loadedDetailKey === detailKey;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    void payoutService
      .upcomingOpportunities(page)
      .then((response) => {
        if (!active) return;
        setGroups(response.items);
        setTotalGroups(response.pagination.totalItems);
        setTotalPages(response.pagination.totalPages);
        setPage(response.pagination.page);
        setLoadedPage(response.pagination.page);
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoadedPage(page);
          setError(cause instanceof Error ? cause.message : 'Could not load upcoming payouts');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page]);

  useEffect(() => {
    if (!selected) return;
    let active = true;
    setLoadingDetail(true);
    setDetailError('');
    void payoutService
      .upcoming(detailPage, selected.opportunityId)
      .then((response) => {
        if (!active) return;
        setOwnerships(response.items);
        setDetailTotal(response.pagination.totalItems);
        setDetailPages(response.pagination.totalPages);
        setDetailPage(response.pagination.page);
        setLoadedDetailKey(`${selected.opportunityId}:${response.pagination.page}`);
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoadedDetailKey(`${selected.opportunityId}:${detailPage}`);
          setDetailError(cause instanceof Error ? cause.message : 'Could not load members');
        }
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });
    return () => {
      active = false;
    };
  }, [selected, detailPage]);

  const open = (group: UpcomingOpportunity) => {
    setSelected(group);
    setDetailPage(1);
    setOwnerships([]);
    setLoadedDetailKey(null);
    setDetailTotal(group.ownershipCount);
    setDetailPages(1);
    dialogRef.current?.showModal();
  };

  return (
    <>
      <section className="app-surface overflow-hidden rounded-2xl border">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4 sm:px-5">
          <div>
            <div className="flex items-center gap-2">
              <CalendarClock aria-hidden="true" className="size-4 text-brand" />
              <h2 className="text-base font-semibold">Upcoming payouts</h2>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Grouped by opportunity · estimates only
            </p>
          </div>
          <span className="rounded-full bg-brand/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-brand">
            {groupReady ? `${totalGroups} opportunities` : 'Loading…'}
          </span>
        </div>
        {!groupReady ? (
          <p className="p-10 text-center text-xs text-muted-foreground">Loading opportunities…</p>
        ) : error ? (
          <p role="alert" className="text-destructive p-6 text-xs">
            {error}
          </p>
        ) : groups.length === 0 ? (
          <p className="p-10 text-center text-xs text-muted-foreground">
            No active ownership payouts are scheduled.
          </p>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/35 text-muted-foreground">
                  <tr>
                    {['Opportunity', 'Next due', 'Members', 'Capital', 'Indicative return', ''].map(
                      (label, index) => (
                        <th
                          key={`${label}-${index}`}
                          scope="col"
                          className="whitespace-nowrap px-4 py-3 font-semibold"
                        >
                          {label}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {groups.map((group) => (
                    <tr key={group.opportunityId} className="hover:bg-muted/20">
                      <td className="max-w-64 px-4 py-3 font-semibold text-foreground">
                        {group.title}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {date(group.nextDueAt)}
                        {group.overdueCount > 0 ? (
                          <span className="ml-2 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            {group.overdueCount} overdue
                          </span>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                        {group.memberCount}{' '}
                        <span className="text-muted-foreground">
                          / {group.ownershipCount} positions
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums">
                        {money(group.capitalMinorUnits)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                        {group.unestimatedCount === group.ownershipCount
                          ? 'Unavailable'
                          : money(group.estimatedReturnMinorUnits)}
                        {group.unestimatedCount > 0 &&
                        group.unestimatedCount < group.ownershipCount ? (
                          <span className="block text-[10px] text-muted-foreground">
                            {group.unestimatedCount} without estimate
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => open(group)}
                          className="inline-flex items-center gap-1 rounded-lg border border-brand/25 bg-brand/5 px-2.5 py-1.5 font-semibold text-brand hover:bg-brand/10"
                        >
                          View members <ArrowUpRight aria-hidden="true" className="size-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="divide-y md:hidden">
              {groups.map((group) => (
                <div key={group.opportunityId} className="space-y-3 p-4 text-xs">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold text-foreground">{group.title}</h3>
                    <button
                      type="button"
                      onClick={() => open(group)}
                      aria-label={`View members for ${group.title}`}
                      className="grid size-8 shrink-0 place-items-center rounded-lg border border-brand/25 bg-brand/5 text-brand"
                    >
                      <ArrowUpRight className="size-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                    <span>
                      Next due{' '}
                      <strong className="block font-medium text-foreground">
                        {date(group.nextDueAt)}
                      </strong>
                    </span>
                    <span>
                      Members{' '}
                      <strong className="block font-medium text-foreground">
                        {group.memberCount} · {group.ownershipCount} positions
                      </strong>
                    </span>
                    <span>
                      Capital{' '}
                      <strong className="block font-medium text-foreground">
                        {money(group.capitalMinorUnits)}
                      </strong>
                    </span>
                    <span>
                      Indicative{' '}
                      <strong className="block font-medium text-foreground">
                        {group.unestimatedCount === group.ownershipCount
                          ? 'Unavailable'
                          : money(group.estimatedReturnMinorUnits)}
                      </strong>
                    </span>
                  </div>
                  {group.overdueCount > 0 || group.unestimatedCount > 0 ? (
                    <p className="text-amber-700">
                      {group.overdueCount > 0 ? `${group.overdueCount} overdue` : ''}
                      {group.overdueCount > 0 && group.unestimatedCount > 0 ? ' · ' : ''}
                      {group.unestimatedCount > 0
                        ? `${group.unestimatedCount} without estimate`
                        : ''}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t px-4 py-3 text-xs text-muted-foreground sm:px-5">
              <span>{groupReady ? `${totalGroups} opportunities` : 'Loading…'}</span>
              <Pages page={page} totalPages={totalPages} onChange={setPage} />
            </div>
          </>
        )}
      </section>
      <dialog
        ref={dialogRef}
        onClose={() => setSelected(null)}
        aria-labelledby="upcoming-members-title"
        className="max-h-[90dvh] w-[min(96vw,72rem)] rounded-2xl border bg-background p-0 text-foreground shadow-2xl backdrop:bg-slate-950/60"
      >
        <div className="flex items-start justify-between gap-3 border-b p-4 sm:p-5">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-brand">
              Upcoming payouts
            </p>
            <h2 id="upcoming-members-title" className="mt-1 text-base font-semibold">
              {selected?.title}
            </h2>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <UsersRound className="size-3.5" /> {detailReady ? detailTotal : '…'} scheduled
              positions
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close member list"
            className="grid size-8 shrink-0 place-items-center rounded-lg border hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="max-h-[65dvh] overflow-auto">
          {!detailReady ? (
            <p className="p-10 text-center text-xs text-muted-foreground">Loading members…</p>
          ) : detailError ? (
            <p role="alert" className="text-destructive p-6 text-xs">
              {detailError}
            </p>
          ) : ownerships.length === 0 ? (
            <p className="p-10 text-center text-xs text-muted-foreground">
              No scheduled positions remain.
            </p>
          ) : (
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="sticky top-0 bg-muted text-muted-foreground">
                <tr>
                  {['Member', 'Due', 'Cycle', 'Capital', 'Indicative return', 'Treatment'].map(
                    (label) => (
                      <th key={label} scope="col" className="px-4 py-3 font-semibold">
                        {label}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y">
                {ownerships.map((item) => (
                  <tr key={item._id}>
                    <td className="px-4 py-3">
                      <span className="font-medium">{item.userId?.name ?? 'Unknown member'}</span>
                      <span className="block text-[11px] text-muted-foreground">
                        {item.userId?.email ?? '—'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{date(item.nextAccrualAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                      {item.nextCycle} / {item.scheduledReturnCycles}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                      {money(item.investmentCapitalMinorUnits)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                      {item.estimatedReturnMinorUnits == null
                        ? 'Unavailable'
                        : money(item.estimatedReturnMinorUnits)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {item.rolloverElection === 'COMPOUND' ||
                      (item.rolloverElection == null && item.rolloverCompoundsReturns)
                        ? 'Rollover'
                        : 'Wallet'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="flex items-center justify-between border-t px-4 py-3 text-xs text-muted-foreground sm:px-5">
          <span>{detailReady ? detailTotal : 'Loading…'} positions</span>
          {detailReady && (
            <Pages page={detailPage} totalPages={detailPages} onChange={setDetailPage} />
          )}
        </div>
      </dialog>
    </>
  );
}
