'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  MdSearch,
  MdTune,
  MdChevronLeft,
  MdChevronRight,
  MdVisibility,
  MdDownload,
} from 'react-icons/md';
import { DashboardShell } from '@/components/dashboard/shell';
import { cn } from '@/lib/utils';
import {
  exportMembersCsv,
  getMembers,
  type AdminMember,
} from '@/lib/services/member-operations-service';
import { notify } from '@/lib/notify';
import { DateRangeFilter } from '@/components/ui/date-range-filter';
import { defaultAdminDateRange, type AdminDateRange } from '@/lib/date-range';

export default function MembersPage(): React.JSX.Element {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [kycFilter, setKycFilter] = useState('All KYC');
  const [isKycFilterOpen, setIsKycFilterOpen] = useState(false);
  const [membershipFilter, setMembershipFilter] = useState('All membership');
  const [isMembershipFilterOpen, setIsMembershipFilterOpen] = useState(false);
  const [members, setMembers] = useState<AdminMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [range, setRange] = useState<AdminDateRange | 'all'>('all');
  const [isExporting, setIsExporting] = useState(false);
  const pageSize = 20;

  useEffect(() => {
    setIsLoading(true);
    const timer = window.setTimeout(() => {
      const status =
        statusFilter === 'Active'
          ? 'active'
          : statusFilter === 'Email pending'
            ? 'pending'
            : statusFilter === 'Suspended'
              ? 'suspended'
              : 'all';
      if (range !== 'all' && range.preset === 'custom' && (!range.from || !range.to)) return;
      const kyc =
        kycFilter === 'KYC complete'
          ? 'complete'
          : kycFilter === 'KYC incomplete'
            ? 'incomplete'
            : 'all';
      const memberStatus =
        membershipFilter === 'Active members'
          ? 'active'
          : membershipFilter === 'Pending members'
            ? 'pending'
            : membershipFilter === 'Community members'
              ? 'community'
              : 'all';
      void getMembers({
        page,
        limit: pageSize,
        search: search.trim(),
        status,
        kyc,
        memberStatus,
        range,
      })
        .then(
          (response) => {
            setMembers(response.items);
            setTotalItems(response.pagination.totalItems);
            setTotalPages(response.pagination.totalPages);
          },
          (error: unknown) =>
            notify.error(error instanceof Error ? error.message : 'Could not load members'),
        )
        .finally(() => setIsLoading(false));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [kycFilter, membershipFilter, page, range, search, statusFilter]);

  return (
    <DashboardShell title="Members" description="Manage user accounts and portfolios">
      <div className="mx-auto max-w-6xl">
        {/* Header Controls */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-md">
            <MdSearch className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border bg-background py-2 pl-9 pr-4 text-sm outline-none transition focus:border-brand focus:ring-1 focus:ring-brand"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className="flex w-max items-center gap-2 rounded-xl border bg-background px-4 py-2 text-sm font-medium transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <MdTune className="size-4" />
                Account: {statusFilter}
              </button>
              {isFilterOpen && (
                <div className="absolute right-0 top-full z-10 mt-2 w-48 rounded-xl border bg-surface p-2 shadow-xl">
                  <div className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Status
                  </div>
                  {['All', 'Active', 'Email pending', 'Suspended'].map((status) => (
                    <button
                      key={status}
                      onClick={() => {
                        setStatusFilter(status);
                        setPage(1);
                        setIsFilterOpen(false);
                      }}
                      className={cn(
                        'w-full rounded-lg px-3 py-2 text-left text-sm transition hover:bg-muted',
                        statusFilter === status && 'bg-brand/10 font-medium text-brand',
                      )}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsKycFilterOpen(!isKycFilterOpen)}
                className="flex w-max items-center gap-2 rounded-xl border bg-background px-4 py-2 text-sm font-medium transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <MdTune className="size-4" />
                {kycFilter}
              </button>
              {isKycFilterOpen ? (
                <div className="absolute right-0 top-full z-10 mt-2 w-48 rounded-xl border bg-surface p-2 shadow-xl">
                  <div className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    KYC progress
                  </div>
                  {['All KYC', 'KYC complete', 'KYC incomplete'].map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        setKycFilter(option);
                        setPage(1);
                        setIsKycFilterOpen(false);
                      }}
                      className={cn(
                        'w-full rounded-lg px-3 py-2 text-left text-sm transition hover:bg-muted',
                        kycFilter === option && 'bg-brand/10 font-medium text-brand',
                      )}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsMembershipFilterOpen(!isMembershipFilterOpen)}
                className="flex w-max items-center gap-2 rounded-xl border bg-background px-4 py-2 text-sm font-medium transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <MdTune className="size-4" />
                {membershipFilter}
              </button>
              {isMembershipFilterOpen ? (
                <div className="absolute right-0 top-full z-10 mt-2 w-52 rounded-xl border bg-surface p-2 shadow-xl">
                  <div className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Membership
                  </div>
                  {['All membership', 'Community members', 'Pending members', 'Active members'].map(
                    (option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setMembershipFilter(option);
                          setPage(1);
                          setIsMembershipFilterOpen(false);
                        }}
                        className={cn(
                          'w-full rounded-lg px-3 py-2 text-left text-sm transition hover:bg-muted',
                          membershipFilter === option && 'bg-brand/10 font-medium text-brand',
                        )}
                      >
                        {option}
                      </button>
                    ),
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button type="button" onClick={() => { setRange('all'); setPage(1); }}
            className={cn('h-10 rounded-xl border px-4 text-sm font-semibold', range === 'all' ? 'bg-brand text-white' : 'bg-background')}>
            All time
          </button>
          <DateRangeFilter
            showAllTime={false}
            value={range === 'all' ? defaultAdminDateRange : range}
            onChange={(value) => {
              setRange(value);
              setPage(1);
            }}
          />
          <button
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border bg-background px-4 text-sm font-semibold transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isExporting}
            onClick={() => {
              if (range !== 'all' && range.preset === 'custom' && (!range.from || !range.to)) {
                notify.error('Choose both dates before exporting a custom range.');
                return;
              }
              setIsExporting(true);
              void exportMembersCsv({
                search: search.trim(),
                status:
                  statusFilter === 'Active'
                    ? 'active'
                    : statusFilter === 'Email pending'
                      ? 'pending'
                      : statusFilter === 'Suspended'
                        ? 'suspended'
                        : 'all',
                kyc:
                  kycFilter === 'KYC complete'
                    ? 'complete'
                    : kycFilter === 'KYC incomplete'
                      ? 'incomplete'
                      : 'all',
                memberStatus:
                  membershipFilter === 'Active members'
                    ? 'active'
                    : membershipFilter === 'Pending members'
                      ? 'pending'
                      : membershipFilter === 'Community members'
                        ? 'community'
                        : 'all',
                range,
              })
                .then(() => notify.success('Member CSV download started.'))
                .catch((error: unknown) =>
                  notify.error(error instanceof Error ? error.message : 'Could not export members'),
                )
                .finally(() => setIsExporting(false));
            }}
            type="button"
          >
            <MdDownload className="size-4" />
            {isExporting ? 'Preparing CSV…' : 'Download CSV'}
          </button>
        </div>

        {/* Data Table */}
        <div className="app-surface overflow-hidden rounded-2xl border shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/30">
                <tr>
                  <th className="px-6 py-4 font-semibold text-muted-foreground">User</th>
                  <th className="px-6 py-4 font-semibold text-muted-foreground">Join Date</th>
                  <th className="px-6 py-4 font-semibold text-muted-foreground">Membership</th>
                  <th className="px-6 py-4 font-semibold text-muted-foreground">Role</th>
                  <th className="px-6 py-4 text-right font-semibold text-muted-foreground">
                    Active Inv.
                  </th>
                  <th className="px-6 py-4 text-right font-semibold text-muted-foreground">
                    Total Invested
                  </th>
                  <th className="px-6 py-4 font-semibold text-muted-foreground">Status</th>
                  <th className="px-6 py-4 font-semibold text-muted-foreground">KYC</th>
                  <th className="px-6 py-4 text-right font-semibold text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {members.map((member) => (
                  <tr key={member._id} className="transition hover:bg-muted/30">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/10 font-sans font-semibold text-brand">
                          {member.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{member.name}</p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {new Date(member.createdAt).toLocaleDateString('en-NG')}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider',
                          member.memberStatus === 'active'
                            ? 'bg-brand/10 text-brand'
                            : member.memberStatus === 'pending'
                              ? 'bg-amber-500/10 text-amber-700'
                              : 'bg-sky-500/10 text-sky-600',
                        )}
                      >
                        {member.memberStatus === 'active'
                          ? 'Active member'
                          : member.memberStatus === 'pending'
                            ? 'Pending member'
                            : 'Community'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-brand">
                        {member.roles?.join(', ') || 'Member'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-medium">
                      {member.activeOwnershipCount ?? 0}
                    </td>
                    <td className="px-6 py-4 text-right font-medium">
                      {new Intl.NumberFormat('en-NG', {
                        style: 'currency',
                        currency: 'NGN',
                        maximumFractionDigits: 0,
                      }).format((member.totalInvestedMinorUnits ?? 0) / 100)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider',
                          member.status === 'active' && member.emailVerifiedAt
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : member.status === 'active'
                              ? 'bg-amber-500/10 text-amber-500'
                              : 'bg-red-500/10 text-red-500',
                        )}
                      >
                        {member.status === 'suspended'
                          ? 'Suspended'
                          : member.emailVerifiedAt
                            ? 'Active'
                            : 'Email pending'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider',
                          getMemberKycProgress(member).complete
                            ? 'bg-emerald-500/10 text-emerald-600'
                            : 'bg-amber-500/10 text-amber-600',
                        )}
                      >
                        {getMemberKycProgress(member).completed}/3
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/members/${member._id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-3 py-1.5 text-xs font-medium transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                      >
                        <MdVisibility className="size-3.5" />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
                {!isLoading && members.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-10 text-center text-muted-foreground">
                      No members match this view.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between border-t p-4">
            <p className="text-xs text-muted-foreground">
              {totalItems === 0
                ? 'No members'
                : `Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, totalItems)} of ${totalItems}`}
            </p>
            <div className="flex items-center gap-2">
              <span className="px-2 text-xs text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page <= 1 || isLoading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="grid size-8 place-items-center rounded-lg border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
              >
                <MdChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                disabled={page >= totalPages || isLoading}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                className="grid size-8 place-items-center rounded-lg border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
              >
                <MdChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

function getMemberKycProgress(member: AdminMember): Readonly<{
  completed: number;
  complete: boolean;
}> {
  const completed = Number.isInteger(member.kycCompletedSteps)
    ? member.kycCompletedSteps
    : [member.bvnVerifiedAt, member.ninVerifiedAt, member.phoneVerifiedAt].filter(Boolean).length;
  return { completed, complete: completed === 3 };
}
