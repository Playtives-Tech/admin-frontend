'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { MdAdd, MdCalendarMonth, MdDeleteOutline, MdGridView } from 'react-icons/md';
import { DashboardShell } from '@/components/dashboard/shell';
import { ListPagination, usePageSlice } from '@/components/dashboard/list-pagination';
import { useAuth } from '@/components/providers/auth-provider';
import { Opportunity, opportunityService } from '@/lib/services/opportunity-service';

export default function OpportunitiesPage(): React.JSX.Element {
  const { user } = useAuth();
  const isSuperAdmin = user?.roles.includes('SUPER_ADMIN') ?? false;
  const [items, setItems] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'CURRENT' | 'DRAFT' | 'CLOSED'>('ALL');
  useEffect(() => {
    const load = () =>
      opportunityService
        .list()
        .then(setItems)
        .catch((value: unknown) =>
          setError(value instanceof Error ? value.message : 'Unable to load opportunities'),
        )
        .finally(() => setLoading(false));
    void load();
    return opportunityService.subscribe(() => void load());
  }, []);
  const standardItems = items.filter((item) => !item.historicalOnly);
  const visibleItems = standardItems.filter((item) => {
    const closed = item.isConcluded || ['COMPLETED', 'CANCELLED', 'DELETING'].includes(item.status);
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'CLOSED') return closed;
    if (statusFilter === 'DRAFT') return item.status === 'DRAFT' && !closed;
    return !closed && item.status !== 'DRAFT';
  });
  const pagination = usePageSlice(visibleItems, 12, statusFilter);
  // Historical opportunity cards are retained in data but hidden from this editor view.
  return (
    <DashboardShell title="Opportunities" description="Manage platform opportunities">
      <div className="mx-auto max-w-6xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-sans text-xl font-semibold">Opportunity library</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              {standardItems.length} member-facing opportunities
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {/* Historical opportunity creation is paused; use Members → Assign existing ownership. */}
            <Link
              href="/opportunities/new"
              className="flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground"
            >
              <MdAdd />
              Create opportunity
            </Link>
          </div>
        </div>
        <nav
          aria-label="Opportunity sections"
          className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border bg-card p-1.5"
        >
          {(['ALL', 'CURRENT', 'DRAFT', 'CLOSED'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatusFilter(value)}
              className={`shrink-0 rounded-xl px-4 py-2 text-xs font-semibold ${statusFilter === value ? 'bg-brand text-brand-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
            >
              {value === 'ALL'
                ? 'All'
                : value === 'CURRENT'
                  ? 'Current'
                  : value === 'DRAFT'
                    ? 'Drafts'
                    : 'Closed'}
            </button>
          ))}
        </nav>
        {loading ? (
          <div className="p-16 text-center text-sm text-muted-foreground">
            Loading opportunities…
          </div>
        ) : error ? (
          <div className="border-destructive/30 text-destructive rounded-xl border p-6 text-sm">
            {error}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed">
            <MdGridView className="mb-3 size-8 text-muted-foreground" />
            <h3 className="font-semibold">No public opportunities yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Create a public opportunity to begin.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border bg-card">
            <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
              {pagination.pageItems.map((item) => {
                const isClosed = item.isConcluded === true;
                return (
                  <article
                    key={item._id}
                    className="app-surface relative isolate overflow-hidden rounded-2xl border p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[10px] font-bold uppercase text-brand">
                        {item.category}
                      </span>
                      <span
                        className={
                          isClosed
                            ? 'text-xs font-bold text-red-600'
                            : item.status === 'PUBLISHED'
                              ? 'text-xs font-bold text-emerald-600'
                              : 'text-xs font-bold text-amber-600'
                        }
                      >
                        {isClosed ? 'CLOSED' : item.status}
                      </span>
                    </div>
                    <h2 className="mt-4 line-clamp-2 text-lg font-semibold">{item.title}</h2>
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                      {item.summary}
                    </p>
                    <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-muted-foreground">Unit price</p>
                        <p className="font-semibold">
                          ₦{(item.pricePerUnitMinorUnits / 100).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Available</p>
                        <p className="font-semibold">{item.availableUnits.toLocaleString()}</p>
                      </div>
                    </div>
                    <div
                      className={`mt-5 flex items-center justify-between border-t pt-4 text-xs text-muted-foreground ${isClosed ? 'relative z-20 rounded-lg bg-background/90 px-2' : ''}`}
                    >
                      <span className="flex items-center gap-1">
                        <MdCalendarMonth />
                        {item.offerClosesAt
                          ? `Closes ${new Date(item.offerClosesAt).toLocaleDateString()}`
                          : item.memberAvailabilityDate
                            ? `Opens ${new Date(item.memberAvailabilityDate).toLocaleDateString()}`
                            : 'Offer dates required'}
                      </span>
                      <span className="flex items-center gap-3">
                        <Link
                          href={`/opportunities/${item._id}`}
                          className="font-semibold text-brand"
                        >
                          Edit
                        </Link>
                        {isClosed ? (
                          <Link
                            href={`/opportunities/${item._id}/duplicate`}
                            className="font-semibold text-brand"
                          >
                            Create new from this
                          </Link>
                        ) : null}
                        {isSuperAdmin ? (
                          <Link
                            href={`/opportunities/${item._id}/delete`}
                            aria-label={`Delete ${item.title}`}
                            className="text-red-600"
                          >
                            <MdDeleteOutline />
                          </Link>
                        ) : null}
                      </span>
                    </div>
                    {isClosed ? (
                      <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-white/25 backdrop-blur-[3px] dark:bg-black/20">
                        <span className="-rotate-[18deg] border-y-4 border-red-600/80 px-8 py-2 text-4xl font-black uppercase tracking-[0.2em] text-red-600/90 drop-shadow-[0_2px_2px_rgba(255,255,255,0.8)] sm:text-5xl">
                          Closed
                        </span>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
            <ListPagination {...pagination} onPageChange={pagination.setPage} />
          </div>
        )}
        {/* Historical opportunity section is paused; preserve its editor for a future reactivation.
        <section className="mt-10 border-t pt-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Historical opportunities</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Full opportunities for legacy ownerships; visible only to assigned members.
              </p>
            </div>
            <Link href="/opportunities/legacy/new" className="text-sm font-semibold text-brand">
              Create historical opportunity
            </Link>
          </div>
          {historicalItems.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
              No historical opportunities created yet.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {historicalItems.map((item) => (
                <div key={item._id} className="rounded-2xl border bg-background p-5">
                  <span className="text-xs font-bold uppercase text-brand">Historical · NGN</span>
                  <h3 className="mt-2 font-semibold">{item.title}</h3>
                  {item.summary && (
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                      {item.summary}
                    </p>
                  )}
                  <div className="mt-4 flex gap-4 text-sm font-semibold text-brand">
                    <Link href={`/opportunities/${item._id}`}>Edit details</Link>
                    <Link href="/legacy">Assign ownership →</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        */}
      </div>
    </DashboardShell>
  );
}
