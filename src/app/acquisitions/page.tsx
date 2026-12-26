'use client';

import { MdDownload } from 'react-icons/md';
import { useEffect, useMemo, useState } from 'react';
import { DashboardShell } from '@/components/dashboard/shell';
import { useAuth } from '@/components/providers/auth-provider';
import {
  acquisitionService,
  hasVariableProjectedDistribution,
  projectedDistributionLabel,
  projectedDistributionSupportingText,
  projectedReturnForAcquisition,
  type AdminAcquisition,
} from '@/lib/services/acquisition-service';
import { notify } from '@/lib/notify';
import { DateRangeFilter } from '@/components/ui/date-range-filter';
import { defaultAdminDateRange, type AdminDateRange } from '@/lib/date-range';

const money = (value: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(value / 100);

const statusClass: Record<AdminAcquisition['status'], string> = {
  ACTIVE: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  COMPLETED: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  CANCELLED: 'bg-red-500/10 text-red-700 dark:text-red-300',
  REVERSING: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  REVERSED: 'bg-slate-500/10 text-slate-700 dark:text-slate-300',
};

export default function AcquisitionsPage(): React.JSX.Element {
  const { user } = useAuth();
  const isSuperAdmin = user?.roles.includes('SUPER_ADMIN') ?? false;
  const [items, setItems] = useState<AdminAcquisition[]>([]);
  const [activeOwnerCount, setActiveOwnerCount] = useState<number | null>(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [opportunityId, setOpportunityId] = useState('all');
  const [status, setStatus] = useState<'all' | AdminAcquisition['status']>('all');
  const [classification, setClassification] = useState<'all' | 'genuine' | 'internal'>('genuine');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [range, setRange] = useState<AdminDateRange>(defaultAdminDateRange);
  const [selected, setSelected] = useState<AdminAcquisition | null>(null);
  const [reason, setReason] = useState('');
  const [walletAction, setWalletAction] = useState<'CREDIT_WALLET' | 'DO_NOT_CREDIT' | null>(null);
  const [reversing, setReversing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [closingInternal, setClosingInternal] = useState(false);

  useEffect(() => {
    void acquisitionService
      .list(range)
      .then(setItems)
      .catch((error: unknown) =>
        notify.error(error instanceof Error ? error.message : 'Could not load ownerships'),
      );
  }, [range]);

  useEffect(() => {
    void acquisitionService
      .stats()
      .then((result) => setActiveOwnerCount(result.activeOwnerCount))
      .catch(() => setActiveOwnerCount(null));
  }, []);

  const refreshActiveOwnerCount = (): void => {
    void acquisitionService
      .stats()
      .then((result) => setActiveOwnerCount(result.activeOwnerCount))
      .catch(() => setActiveOwnerCount(null));
  };

  const opportunities = useMemo(
    () =>
      Array.from(
        new Map(items.map((item) => [item.opportunityId._id, item.opportunityId])).values(),
      ),
    [items],
  );
  const visible = items.filter((item) => {
    const search = memberSearch.trim().toLowerCase();
    const matchesMember =
      !search ||
      item.userId.name.toLowerCase().includes(search) ||
      item.userId.email.toLowerCase().includes(search);
    return (
      matchesMember &&
      (opportunityId === 'all' || item.opportunityId._id === opportunityId) &&
      (status === 'all' || item.status === status) &&
      (classification === 'all' ||
        (classification === 'internal' ? item.isFake === true : item.isFake !== true))
    );
  });
  const currentPage = Math.min(page, Math.max(1, Math.ceil(visible.length / pageSize)));
  const pageStart = (currentPage - 1) * pageSize;
  const totalExpected = visible.reduce(
    (total, item) =>
      total +
      (item.isFake || item.status === 'REVERSED' || item.status === 'REVERSING'
        ? 0
        : hasVariableProjectedDistribution(item)
          ? 0
          : projectedReturnForAcquisition(item)),
    0,
  );
  const activeAmount = visible.reduce(
    (total, item) =>
      total +
      (item.isFake || item.status === 'REVERSED' || item.status === 'REVERSING'
        ? 0
        : item.amountMinorUnits),
    0,
  );
  const currentOwnershipCount = visible.filter(
    (item) => !item.isFake && item.status !== 'REVERSED' && item.status !== 'REVERSING',
  ).length;
  const internalInvested = visible.reduce(
    (total, item) =>
      total +
      (item.isFake && item.status !== 'REVERSED' && item.status !== 'REVERSING'
        ? item.amountMinorUnits
        : 0),
    0,
  );
  const internalProjected = visible.reduce(
    (total, item) =>
      total +
      (item.isFake &&
      item.status !== 'REVERSED' &&
      item.status !== 'REVERSING' &&
      !hasVariableProjectedDistribution(item)
        ? projectedReturnForAcquisition(item)
        : 0),
    0,
  );

  const reverseOwnership = async (): Promise<void> => {
    if (!selected || reason.trim().length < 3 || !walletAction) return;
    setReversing(true);
    try {
      const updated = await acquisitionService.reverse(selected._id, reason.trim(), walletAction);
      setItems((current) => current.map((item) => (item._id === updated._id ? updated : item)));
      refreshActiveOwnerCount();
      setSelected(null);
      setReason('');
      setWalletAction(null);
      notify.success(
        walletAction === 'CREDIT_WALLET'
          ? 'Ownership reversed, units restored, and member wallet credited'
          : 'Ownership reversed and units restored without a wallet credit',
      );
    } catch (error: unknown) {
      notify.error(error instanceof Error ? error.message : 'Could not reverse ownership');
    } finally {
      setReversing(false);
    }
  };

  const closeInternalOwnerships = async (): Promise<void> => {
    if (opportunityId === 'all') return;
    if (
      !window.confirm(
        'Reverse matured Internal ownerships for this opportunity only when their original purchase and added units had no wallet debit? No wallet credit will be made. Wallet-debited ownerships will be skipped.',
      )
    )
      return;
    setClosingInternal(true);
    try {
      const result = await acquisitionService.closeInternalAfterSettlement(opportunityId);
      setItems(await acquisitionService.list(range));
      refreshActiveOwnerCount();
      notify.success(
        `${result.reversed} internal ownership${result.reversed === 1 ? '' : 's'} reversed without wallet credit. ${result.skippedWalletDebits} with wallet debits and ${result.skippedOther} other records skipped.`,
      );
    } catch (error: unknown) {
      notify.error(error instanceof Error ? error.message : 'Could not close internal ownerships');
    } finally {
      setClosingInternal(false);
    }
  };

  const changeClassification = async (item: AdminAcquisition) => {
    const isInternal = !item.isFake;
    const reason = window
      .prompt(
        `Reason for marking this ownership as ${isInternal ? 'Internal' : 'genuine'}? This changes reporting and future payout eligibility, not existing wallet balances.`,
      )
      ?.trim();
    if (reason === undefined) return;
    if (reason.length < 10) {
      notify.error('Enter a reason of at least 10 characters');
      return;
    }
    if (
      !window.confirm(
        `Confirm: mark ${item.opportunityId.title} for ${item.userId.name} as ${isInternal ? 'Internal (no payouts)' : 'genuine (payout eligible)'}?`,
      )
    )
      return;
    try {
      await acquisitionService.reclassify(item._id, { isInternal, reason });
      setItems(await acquisitionService.list(range));
      refreshActiveOwnerCount();
      notify.success('Ownership classification updated');
    } catch (error) {
      notify.error(
        error instanceof Error ? error.message : 'Could not update ownership classification',
      );
    }
  };

  return (
    <DashboardShell
      title="User ownerships"
      description="A concise ledger of member opportunity ownerships."
    >
      <div className="mx-auto max-w-[92rem] space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <DateRangeFilter
            value={range}
            onChange={(nextRange) => {
              setPage(1);
              setRange(nextRange);
            }}
          />
          <button
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border bg-background px-4 text-sm font-semibold transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isExporting}
            onClick={() => {
              if (range.preset === 'custom' && (!range.from || !range.to)) {
                notify.error('Choose both dates before exporting a custom range.');
                return;
              }
              setIsExporting(true);
              void acquisitionService
                .exportCsv({ range, search: memberSearch, opportunityId, status, classification })
                .then(() => notify.success('Ownership CSV download started.'))
                .catch((error: unknown) =>
                  notify.error(
                    error instanceof Error ? error.message : 'Could not export ownerships',
                  ),
                )
                .finally(() => setIsExporting(false));
            }}
            type="button"
          >
            <MdDownload className="size-4" />
            {isExporting
              ? 'Preparing CSV…'
              : `Export ${classification === 'all' ? 'all' : classification} CSV`}
          </button>
        </div>
        <section className="app-surface flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold">Ownership ledger</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Filter to review one member’s ownerships.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={memberSearch}
              onChange={(event) => {
                setPage(1);
                setMemberSearch(event.target.value);
              }}
              placeholder="Search member name or email"
              aria-label="Search member name or email"
              className="h-9 min-w-56 rounded-lg border bg-background px-3 text-xs outline-none placeholder:text-muted-foreground focus:border-brand focus:ring-1 focus:ring-brand"
            />
            <select
              value={opportunityId}
              onChange={(event) => {
                setPage(1);
                setOpportunityId(event.target.value);
              }}
              aria-label="Filter by opportunity"
              className="h-9 min-w-52 rounded-lg border bg-background px-3 text-xs outline-none focus:border-brand focus:ring-1 focus:ring-brand"
            >
              <option value="all">All opportunities</option>
              {opportunities.map((opportunity) => (
                <option key={opportunity._id} value={opportunity._id}>
                  {opportunity.title}
                </option>
              ))}
            </select>
            <select
              value={status}
              onChange={(event) => {
                setPage(1);
                setStatus(event.target.value as 'all' | AdminAcquisition['status']);
              }}
              className="h-9 min-w-40 rounded-lg border bg-background px-3 text-xs outline-none focus:border-brand focus:ring-1 focus:ring-brand"
            >
              <option value="all">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="REVERSING">Reversing</option>
              <option value="REVERSED">Reversed</option>
            </select>
            <select
              value={classification}
              onChange={(event) => {
                setPage(1);
                setClassification(event.target.value as 'all' | 'genuine' | 'internal');
              }}
              aria-label="Filter by classification"
              className="h-9 min-w-40 rounded-lg border bg-background px-3 text-xs outline-none focus:border-brand focus:ring-1 focus:ring-brand"
            >
              <option value="genuine">Genuine only</option>
              <option value="internal">Internal only</option>
              <option value="all">All classifications</option>
            </select>
          </div>
        </section>

        {isSuperAdmin && opportunityId !== 'all' ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 dark:border-amber-900 dark:bg-amber-950/20">
            <p className="text-xs text-amber-900 dark:text-amber-200">
              After a capital payout is approved, close matured Internal ownerships that never
              debited a wallet.
            </p>
            <button
              type="button"
              disabled={closingInternal}
              onClick={() => void closeInternalOwnerships()}
              className="rounded-lg border border-amber-400 bg-background px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 dark:text-amber-200"
            >
              {closingInternal ? 'Closing…' : 'Close eligible internal ownerships'}
            </button>
          </div>
        ) : null}

        <section className="grid gap-3 sm:grid-cols-3">
          <Metric
            label="Active co-funders / co-owners"
            value={activeOwnerCount === null ? '—' : String(activeOwnerCount)}
          />
          <Metric label="Ownerships" value={String(currentOwnershipCount)} />
          <Metric label="Amount invested" value={money(activeAmount)} />
          <Metric label="Fixed projected returns" value={money(totalExpected)} />
          <Metric label="Internal amount invested" value={money(internalInvested)} />
          <Metric label="Internal projected returns" value={money(internalProjected)} />
        </section>

        <section className="app-surface overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[1120px] text-left text-xs">
            <thead className="border-b bg-muted/30 text-muted-foreground">
              <tr>
                {[
                  'Member',
                  'Opportunity',
                  'Source',
                  'Units',
                  'Amount invested',
                  'Projected distribution',
                  'Status',
                  'Created',
                  'Maturity',
                  'Action',
                ].map((label) => (
                  <th
                    key={label}
                    className={`px-4 py-3 font-medium ${label === 'Opportunity' ? 'min-w-72' : ''}`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {visible.slice(pageStart, pageStart + pageSize).map((item) => {
                return (
                  <tr key={item._id} className="hover:bg-muted/20">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-foreground">{item.userId.name}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {item.userId.email}
                      </p>
                    </td>
                    <td className="min-w-72 px-4 py-3 font-medium leading-5">
                      {item.opportunityId.title}
                    </td>
                    <td className="px-4 py-3">
                      <p>
                        {item.acquisitionSource === 'ADMIN_MANUAL'
                          ? 'Admin assigned'
                          : 'Wallet purchase'}
                      </p>
                      {item.isFake ? (
                        <span className="mt-1 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          Internal · no payout
                        </span>
                      ) : null}
                      {item.assignmentReference ? (
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {item.assignmentReference}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{item.units}</td>
                    <td className="px-4 py-3 font-medium">{money(item.amountMinorUnits)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-brand">{projectedDistributionLabel(item)}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {projectedDistributionSupportingText(item)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-[10px] font-semibold ${statusClass[item.status]}`}
                      >
                        {item.status.toLowerCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(item.createdAt).toLocaleDateString('en-NG')}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {item.maturityAt
                        ? new Date(item.maturityAt).toLocaleDateString('en-NG')
                        : '—'}
                    </td>
                    <td className="min-w-56 px-4 py-3">
                      <div className="flex flex-nowrap items-center gap-3 whitespace-nowrap">
                        {isSuperAdmin &&
                        (item.status === 'ACTIVE' || item.status === 'COMPLETED') ? (
                          <button
                            type="button"
                            disabled={!item.canReclassify}
                            title={
                              item.reclassificationBlockedReason ?? 'Change admin classification'
                            }
                            onClick={() => void changeClassification(item)}
                            className="shrink-0 font-semibold text-brand disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Mark {item.isFake ? 'genuine' : 'Internal'}
                          </button>
                        ) : null}
                        {isSuperAdmin &&
                        (item.status === 'ACTIVE' || item.status === 'COMPLETED') ? (
                          <button
                            type="button"
                            disabled={!item.canReverse}
                            title={item.reversalBlockedReason ?? 'Reverse this ownership'}
                            onClick={() => {
                              if (!item.canReverse) return;
                              setSelected(item);
                              setReason('');
                              setWalletAction(null);
                            }}
                            className="shrink-0 rounded-lg border border-red-200 px-3 py-2 font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:border-muted disabled:bg-muted/40 disabled:text-muted-foreground dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/30"
                          >
                            {item.canReverse ? 'Reverse' : 'Processed'}
                          </button>
                        ) : item.status === 'REVERSED' ? (
                          <span className="text-[11px] text-muted-foreground">
                            {item.refundedMinorUnits
                              ? `${money(item.refundedMinorUnits)} refunded`
                              : item.reversalWalletAction === 'DO_NOT_CREDIT'
                                ? 'Units restored · no wallet credit'
                                : 'Units restored'}
                          </span>
                        ) : (
                          '—'
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-muted-foreground">
                    No ownerships match this member.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>
            {visible.length === 0
              ? '0 results'
              : `${pageStart + 1}–${Math.min(pageStart + pageSize, visible.length)} of ${visible.length}`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
              className="rounded-lg border px-3 py-2 font-medium text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <span className="min-w-14 text-center">
              {currentPage} / {Math.max(1, Math.ceil(visible.length / pageSize))}
            </span>
            <button
              type="button"
              disabled={currentPage * pageSize >= visible.length}
              onClick={() => setPage(currentPage + 1)}
              className="rounded-lg border px-3 py-2 font-medium text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
        {selected ? (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="reverse-title"
              className="app-surface w-full max-w-lg rounded-2xl border p-5 shadow-2xl"
            >
              <h2 id="reverse-title" className="text-base font-semibold">
                Reverse this ownership?
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {selected.units} units in {selected.opportunityId.title} will be returned to
                availability. Choose whether {money(selected.amountMinorUnits)} should also be
                returned to the member’s available wallet balance.
              </p>
              <fieldset className="mt-5">
                <legend className="text-xs font-semibold">Wallet settlement</legend>
                <div className="mt-2 grid gap-3">
                  <label
                    className={`cursor-pointer rounded-xl border p-4 ${walletAction === 'CREDIT_WALLET' ? 'border-brand bg-brand/5 ring-1 ring-brand' : ''}`}
                  >
                    <span className="flex items-start gap-3">
                      <input
                        checked={walletAction === 'CREDIT_WALLET'}
                        className="mt-1"
                        name="reversal-wallet-action"
                        onChange={() => setWalletAction('CREDIT_WALLET')}
                        type="radio"
                      />
                      <span>
                        <strong className="block text-sm">Reverse and return money</strong>
                        <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                          Restore the units and credit {money(selected.amountMinorUnits)} to the
                          member’s Playtives Wallet.
                        </span>
                      </span>
                    </span>
                  </label>
                  <label
                    className={`cursor-pointer rounded-xl border p-4 ${walletAction === 'DO_NOT_CREDIT' ? 'border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/20' : ''}`}
                  >
                    <span className="flex items-start gap-3">
                      <input
                        checked={walletAction === 'DO_NOT_CREDIT'}
                        className="mt-1"
                        name="reversal-wallet-action"
                        onChange={() => setWalletAction('DO_NOT_CREDIT')}
                        type="radio"
                      />
                      <span>
                        <strong className="block text-sm">Reverse without wallet credit</strong>
                        <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                          Restore the units with no wallet credit. Available only when neither the
                          purchase nor added units debited the member’s wallet.
                        </span>
                      </span>
                    </span>
                  </label>
                </div>
              </fieldset>
              <label className="mt-5 block text-xs font-semibold" htmlFor="reversal-reason">
                Reason for reversal
              </label>
              <textarea
                id="reversal-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={500}
                rows={4}
                placeholder="Explain why this ownership is being reversed."
                className="mt-2 w-full resize-none rounded-xl border bg-background p-3 text-sm outline-none focus:border-brand focus:ring-1 focus:ring-brand"
              />
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                Reversal is blocked if returns or a maturity payout have already been processed.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={reversing}
                  onClick={() => {
                    setSelected(null);
                    setWalletAction(null);
                  }}
                  className="rounded-lg border px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={reversing || reason.trim().length < 3 || !walletAction}
                  onClick={() => void reverseOwnership()}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {reversing ? 'Reversing…' : 'Confirm reversal'}
                </button>
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </DashboardShell>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <article className="app-surface rounded-xl border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 text-lg font-semibold">{value}</p>
    </article>
  );
}
