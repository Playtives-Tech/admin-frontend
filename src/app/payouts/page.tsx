'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MdAccountBalanceWallet,
  MdChevronLeft,
  MdChevronRight,
  MdClose,
  MdPendingActions,
  MdPayments,
  MdRefresh,
  MdVisibility,
} from 'react-icons/md';
import { ArrowLeft } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/shell';
import { useAuth } from '@/components/providers/auth-provider';
import { notify } from '@/lib/notify';
import {
  payoutService,
  type MaturityPayout,
  type MaturityPayoutStatus,
  type PayoutDetail,
  type CapitalReturnOpportunity,
} from '@/lib/services/payout-service';
import { DateRangeFilter } from '@/components/ui/date-range-filter';
import { ActionPending } from '@/components/ui/action-pending';
import { defaultAdminDateRange, type AdminDateRange } from '@/lib/date-range';
import { MonthlyDistributionPanel } from '@/components/payouts/monthly-distribution-panel';
import { CapitalReturnBulkModal } from '@/components/payouts/capital-return-bulk-modal';
import { UpcomingOpportunityPanel } from '@/components/payouts/upcoming-opportunity-panel';
import {
  PayoutOpportunityGroups,
  type PayoutGroupRow,
} from '@/components/payouts/payout-opportunity-groups';

const money = (value: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(value / 100);
const date = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString('en-NG', { dateStyle: 'medium' }) : 'Not available';

export default function PayoutsPage(): React.JSX.Element {
  const { user } = useAuth();
  const isSuperAdmin = user?.roles.includes('SUPER_ADMIN') ?? false;
  const [items, setItems] = useState<MaturityPayout[]>([]);
  const [selectedOpportunity, setSelectedOpportunity] = useState<PayoutGroupRow | null>(null);
  const [groups, setGroups] = useState<CapitalReturnOpportunity[]>([]);
  const [groupPage, setGroupPage] = useState(1);
  const [groupTotal, setGroupTotal] = useState(0);
  const [groupPages, setGroupPages] = useState(1);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [groupRefresh, setGroupRefresh] = useState(0);
  const [status, setStatus] = useState<'ALL' | MaturityPayoutStatus>('ALL');
  const [tab, setTab] = useState<'MONTHLY' | 'PRINCIPAL' | 'UPCOMING'>('MONTHLY');
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [detail, setDetail] = useState<PayoutDetail>();
  const [bulkOpportunityId, setBulkOpportunityId] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reviewAction, setReviewAction] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const [note, setNote] = useState('');
  const [range, setRange] = useState<AdminDateRange>(defaultAdminDateRange);
  const [processingDue, setProcessingDue] = useState(false);
  const [distributionRefreshKey, setDistributionRefreshKey] = useState(0);
  const [loadingItems, setLoadingItems] = useState(true);
  const [loadedItemsKey, setLoadedItemsKey] = useState<string | null>(null);
  const [loadedGroupsKey, setLoadedGroupsKey] = useState<string | null>(null);
  const listRequest = useRef(0);
  const itemsKey = JSON.stringify([status, range, page, selectedOpportunity?.id]);
  const groupsKey = JSON.stringify([status, range, groupPage, groupRefresh]);
  const itemsReady = !loadingItems && loadedItemsKey === itemsKey;
  const groupsReady = !loadingGroups && loadedGroupsKey === groupsKey;
  const load = useCallback(async () => {
    const request = ++listRequest.current;
    setLoadingItems(true);
    try {
      const response = await payoutService.list(
        status === 'ALL' ? undefined : status,
        range,
        page,
        20,
        selectedOpportunity?.id,
      );
      if (request !== listRequest.current) return;
      setItems(response.items);
      setTotalItems(response.pagination.totalItems);
      setTotalPages(response.pagination.totalPages);
      setLoadedItemsKey(itemsKey);
    } catch (error) {
      if (request !== listRequest.current) return;
      setItems([]);
      setTotalItems(0);
      setTotalPages(1);
      setLoadedItemsKey(itemsKey);
      notify.error(error instanceof Error ? error.message : 'Could not load maturity payouts');
    } finally {
      if (request === listRequest.current) setLoadingItems(false);
    }
  }, [page, range, status, selectedOpportunity?.id, itemsKey]);
  useEffect(() => {
    if (tab === 'PRINCIPAL') void load();
  }, [load, tab]);
  useEffect(
    () => () => {
      listRequest.current += 1;
    },
    [],
  );
  useEffect(() => {
    setPage(1);
    setGroupPage(1);
  }, [range, status]);
  useEffect(() => {
    if (tab !== 'PRINCIPAL') return;
    let active = true;
    setLoadingGroups(true);
    void payoutService
      .opportunities(status === 'ALL' ? undefined : status, range, groupPage)
      .then((response) => {
        if (!active) return;
        setGroups(response.items);
        setGroupTotal(response.pagination.totalItems);
        setGroupPages(response.pagination.totalPages);
        setGroupPage(response.pagination.page);
        setLoadedGroupsKey(groupsKey);
      })
      .catch(() => {
        if (active) {
          setGroups([]);
          setGroupTotal(0);
          setGroupPages(1);
          setLoadedGroupsKey(groupsKey);
          notify.error('Could not load capital return summary');
        }
      })
      .finally(() => {
        if (active) setLoadingGroups(false);
      });
    return () => {
      active = false;
    };
  }, [status, range, groupPage, groupRefresh, groupsKey, tab]);
  const open = async (id: string) => {
    setLoadingDetail(true);
    setNote('');
    try {
      setDetail(await payoutService.get(id));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not load payout details');
    } finally {
      setLoadingDetail(false);
    }
  };
  const review = async (action: 'APPROVED' | 'REJECTED', amountNaira?: number) => {
    if (!detail) return;
    if (action === 'REJECTED' && !note.trim()) {
      notify.error('Add a reason before rejecting this payout');
      return;
    }
    if (
      action === 'APPROVED' &&
      (amountNaira == null ||
        !Number.isSafeInteger(Math.round(amountNaira * 100)) ||
        amountNaira < 0)
    ) {
      notify.error('Enter a valid capital return amount');
      return;
    }
    if (
      action === 'APPROVED' &&
      !window.confirm(
        `Return ${money(Math.round((amountNaira ?? 0) * 100))} of principal to ${detail.payout.userId.name}'s wallet?`,
      )
    )
      return;
    setBusy(true);
    setReviewAction(action);
    try {
      await payoutService.review(detail.payout, action, note, amountNaira);
      setDetail(undefined);
      await load();
      setGroupRefresh((current) => current + 1);
      notify.success(
        action === 'APPROVED' ? 'Principal payout approved and credited' : 'Payout rejected',
      );
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Payout review failed');
    } finally {
      setBusy(false);
      setReviewAction(null);
    }
  };
  const processDue = async () => {
    setProcessingDue(true);
    try {
      const result = await payoutService.processDue();
      setDistributionRefreshKey((current) => current + 1);
      await load();
      if (result.eligibleOwnerships === 0) {
        notify.info('No ownership returns are due today. Nothing was changed.');
      } else if (result.failedOwnerships > 0) {
        notify.error(
          `${result.preparedBatches} review batch${result.preparedBatches === 1 ? '' : 'es'} prepared for ${result.eligibleOwnerships - result.failedOwnerships} ownership${result.eligibleOwnerships - result.failedOwnerships === 1 ? '' : 's'}. ${result.failedOwnerships} ownership${result.failedOwnerships === 1 ? '' : 's'} could not be prepared; check the backend log for the exact lifecycle conflict.`,
        );
      } else {
        notify.success(
          result.reconciledOwnerships > 0
            ? `${result.reconciledOwnerships} previously processed ownership${result.reconciledOwnerships === 1 ? '' : 's'} repaired safely without repeating wallet credits.${result.preparedBatches ? ` ${result.preparedBatches} new review batch${result.preparedBatches === 1 ? '' : 'es'} prepared.` : ''}`
            : `${result.eligibleOwnerships} due ownership return${result.eligibleOwnerships === 1 ? '' : 's'} grouped into ${result.preparedBatches} review batch${result.preparedBatches === 1 ? '' : 'es'}.`,
        );
      }
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not process due payouts');
    } finally {
      setProcessingDue(false);
    }
  };
  return (
    <DashboardShell
      title="User payouts"
      description="Review actual monthly earnings first, then return principal for completed fixed-term ownerships."
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap gap-2">
            <button
              onClick={() => setTab('MONTHLY')}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${tab === 'MONTHLY' ? 'border-brand bg-brand text-brand-foreground' : 'bg-background text-muted-foreground hover:border-brand/40 hover:text-foreground'}`}
            >
              <MdPayments className="size-4" />
              Monthly earnings
            </button>
            <button
              onClick={() => {
                setLoadedItemsKey(null);
                setLoadedGroupsKey(null);
                setTab('PRINCIPAL');
              }}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${tab === 'PRINCIPAL' ? 'border-brand bg-brand text-brand-foreground' : 'bg-background text-muted-foreground hover:border-brand/40 hover:text-foreground'}`}
            >
              <MdAccountBalanceWallet className="size-4" />
              Capital returns
            </button>
            <button
              onClick={() => setTab('UPCOMING')}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${tab === 'UPCOMING' ? 'border-brand bg-brand text-brand-foreground' : 'bg-background text-muted-foreground hover:border-brand/40 hover:text-foreground'}`}
            >
              <MdPendingActions className="size-4" />
              Upcoming payouts
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {isSuperAdmin ? (
              <button
                type="button"
                onClick={() => void processDue()}
                disabled={processingDue}
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-3.5 py-2 text-sm font-semibold text-brand-foreground transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                title="Scan ownerships due now and prepare them for admin review. This does not credit wallets."
              >
                <MdRefresh className={`size-4 ${processingDue ? 'animate-spin' : ''}`} />
                {processingDue ? 'Processing due payouts…' : 'Process due payouts'}
              </button>
            ) : null}
            {tab !== 'UPCOMING' ? <DateRangeFilter value={range} onChange={setRange} /> : null}
          </div>
        </div>
        {tab === 'MONTHLY' ? (
          <MonthlyDistributionPanel key={distributionRefreshKey} range={range} />
        ) : tab === 'UPCOMING' ? (
          <UpcomingOpportunityPanel key={distributionRefreshKey} />
        ) : (
          <>
            <div className="pt-2">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                Capital returns
              </p>
              <h2 className="mt-1 font-sans text-base font-semibold">Principal payout review</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Approve the final principal return separately once a fixed-term ownership completes.
              </p>
            </div>
            <div className="flex gap-2 overflow-x-auto">
              {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((value) => (
                <button
                  key={value}
                  onClick={() => setStatus(value)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${status === value ? 'bg-brand text-brand-foreground' : 'bg-muted text-muted-foreground'}`}
                >
                  {value === 'PENDING'
                    ? 'Needs approval'
                    : value === 'ALL'
                      ? 'All'
                      : value[0] + value.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
            {selectedOpportunity ? (
              <button
                type="button"
                onClick={() => setSelectedOpportunity(null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-brand/25 bg-brand/5 px-3 py-2 text-xs font-semibold text-brand hover:bg-brand/10"
              >
                <ArrowLeft className="size-3.5" /> All opportunities{' '}
                <span className="ml-1 text-muted-foreground">/ {selectedOpportunity.title}</span>
              </button>
            ) : (
              <PayoutOpportunityGroups
                title="Capital returns"
                pendingLabel="Needs approval"
                itemLabel="Payouts"
                participantLabel="Members"
                amountLabel="Approved capital"
                rows={(groupsReady ? groups : []).map((group) => ({
                  id: group.opportunityId,
                  title: group.title,
                  itemCount: group.payoutCount,
                  participantCount: group.memberCount,
                  pendingCount: group.pendingCount,
                  approvedCount: group.approvedCount,
                  amountMinorUnits: group.approvedMinorUnits,
                }))}
                page={groupPage}
                totalPages={groupPages}
                totalItems={groupsReady ? groupTotal : 0}
                loading={!groupsReady}
                onPageChange={setGroupPage}
                onOpen={(row) => {
                  setSelectedOpportunity(row);
                  setLoadedItemsKey(null);
                  setPage(1);
                }}
              />
            )}
            {selectedOpportunity ? (
              <>
                {isSuperAdmin && selectedOpportunity.pendingCount > 0 ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setBulkOpportunityId(selectedOpportunity.id)}
                      className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground"
                    >
                      Review and return selected capital
                    </button>
                  </div>
                ) : null}
                <div className="app-surface overflow-x-auto rounded-2xl border">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b bg-muted/30">
                      <tr>
                        {[
                          'Member',
                          'Opportunity',
                          'Units',
                          'Principal',
                          'Projected return',
                          'Total payout',
                          'Status',
                          'Review',
                        ].map((label) => (
                          <th
                            key={label}
                            className="whitespace-nowrap px-4 py-3 font-semibold text-muted-foreground"
                          >
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {itemsReady &&
                        items.map((item) => (
                          <tr key={item._id}>
                            <td className="px-4 py-3">
                              <p className="font-medium">{item.userId.name}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {item.userId.email}
                              </p>
                            </td>
                            <td className="px-4 py-3">{item.opportunityId.title}</td>
                            <td className="px-4 py-3">{item.ownershipId.units}</td>
                            <td className="px-4 py-3 tabular-nums">
                              {money(item.principalMinorUnits)}
                            </td>
                            <td className="px-4 py-3 tabular-nums text-brand">
                              {money(item.returnMinorUnits)}
                            </td>
                            <td className="px-4 py-3 font-semibold tabular-nums">
                              {money(item.actualPayoutMinorUnits ?? item.totalPayoutMinorUnits)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={
                                  item.status === 'PENDING'
                                    ? 'rounded-full bg-amber-100 px-2 py-1 font-semibold text-amber-800'
                                    : ''
                                }
                              >
                                {item.status === 'PENDING'
                                  ? 'Needs approval'
                                  : item.status === 'PROCESSING'
                                    ? 'Processing'
                                    : item.status}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <button
                                disabled={loadingDetail}
                                onClick={() => void open(item._id)}
                                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
                              >
                                <MdVisibility /> Review details
                              </button>
                            </td>
                          </tr>
                        ))}
                      {!itemsReady ? (
                        <tr>
                          <td colSpan={8} className="p-10 text-center text-muted-foreground">
                            Loading capital returns…
                          </td>
                        </tr>
                      ) : (
                        items.length === 0 && (
                          <tr>
                            <td colSpan={8} className="p-10 text-center text-muted-foreground">
                              No payouts match this view.
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                  <div className="flex items-center justify-between border-t p-4 text-xs text-muted-foreground">
                    <span>
                      {itemsReady && totalItems
                        ? `Showing ${(page - 1) * 20 + 1}–${Math.min(page * 20, totalItems)} of ${totalItems}`
                        : itemsReady
                          ? 'No capital returns'
                          : 'Loading…'}
                    </span>
                    <div className="flex items-center gap-2">
                      <span>
                        Page {page} of {itemsReady ? totalPages : '…'}
                      </span>
                      <button
                        disabled={!itemsReady || page <= 1}
                        onClick={() => setPage((current) => current - 1)}
                        className="grid size-8 place-items-center rounded-lg border disabled:opacity-40"
                      >
                        <MdChevronLeft />
                      </button>
                      <button
                        disabled={!itemsReady || page >= totalPages}
                        onClick={() => setPage((current) => current + 1)}
                        className="grid size-8 place-items-center rounded-lg border disabled:opacity-40"
                      >
                        <MdChevronRight />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </>
        )}
      </div>
      {detail && (
        <ReviewPanel
          detail={detail}
          note={note}
          setNote={setNote}
          busy={busy}
          reviewAction={reviewAction}
          close={() => setDetail(undefined)}
          updateDetail={setDetail}
          review={review}
          isSuperAdmin={isSuperAdmin}
        />
      )}
      {bulkOpportunityId ? (
        <CapitalReturnBulkModal
          opportunityId={bulkOpportunityId}
          onClose={() => setBulkOpportunityId(null)}
          onCompleted={() => {
            void load();
            setGroupRefresh((current) => current + 1);
          }}
        />
      ) : null}
    </DashboardShell>
  );
}

function ReviewPanel({
  detail,
  note,
  setNote,
  busy,
  reviewAction,
  close,
  updateDetail,
  review,
  isSuperAdmin,
}: {
  detail: PayoutDetail;
  note: string;
  setNote: (value: string) => void;
  busy: boolean;
  reviewAction: 'APPROVED' | 'REJECTED' | null;
  close: () => void;
  updateDetail: (detail: PayoutDetail | undefined) => void;
  review: (action: 'APPROVED' | 'REJECTED', amountNaira?: number) => Promise<void>;
  isSuperAdmin: boolean;
}) {
  const { payout, wallet, accruals } = detail;
  const [actualAmount, setActualAmount] = useState(
    String((payout.actualPayoutMinorUnits ?? payout.totalPayoutMinorUnits) / 100),
  );
  const reviewable = payout.status === 'PENDING' || payout.status === 'PROCESSING';
  const saveActualAmount = async () => {
    const value = Number(actualAmount);
    if (actualAmount.trim() === '' || !Number.isSafeInteger(Math.round(value * 100)) || value < 0)
      return notify.error('Enter a valid capital return amount');
    try {
      const updated = await payoutService.setActualAmount(payout, value);
      updateDetail({
        ...detail,
        payout: {
          ...payout,
          actualPayoutMinorUnits: updated.actualPayoutMinorUnits,
          revision: updated.revision,
        },
      });
      notify.success('Capital return amount saved');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not save capital return amount');
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-sm">
      <aside className="h-full w-full max-w-3xl overflow-y-auto bg-background shadow-2xl">
        <header className="sticky top-0 z-10 flex items-start justify-between border-b bg-background/95 p-6 backdrop-blur">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand">
              Maturity validation
            </p>
            <h2 className="mt-1 font-sans text-2xl font-semibold">{payout.opportunityId.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review every factor before approving this payout.
            </p>
          </div>
          <button onClick={close} className="rounded-lg border p-2">
            <MdClose />
          </button>
        </header>
        <div className="space-y-6 p-6">
          <Section title="Member and wallet">
            <div className="grid gap-3 sm:grid-cols-2">
              <Metric label="Member" value={payout.userId.name} helper={payout.userId.email} />
              <Metric
                label="Account status"
                value={payout.userId.status}
                helper={`Joined ${date(payout.userId.createdAt)}`}
              />
              <Metric
                label="Deposit balance"
                value={money(wallet.deposit.availableBalanceMinorUnits)}
                helper={`${money(wallet.deposit.pendingBalanceMinorUnits)} pending`}
              />
              <Metric
                label="Earnings balance"
                value={money(wallet.earnings.availableBalanceMinorUnits)}
                helper={`${money(wallet.earnings.lifetimeEarningsMinorUnits)} lifetime earnings`}
              />
              <Metric
                label="Total available wallet"
                value={money(wallet.totalAvailableBalanceMinorUnits)}
              />
            </div>
          </Section>
          <Section title="Opportunity terms">
            <div className="grid gap-3 sm:grid-cols-2">
              <Metric
                label="Opportunity"
                value={payout.opportunityId.title}
                helper={payout.opportunityId.category}
              />
              <Metric label="Location" value={payout.opportunityId.location || 'Not specified'} />
              <Metric
                label="Duration"
                value={`${payout.opportunityId.durationMonths} months`}
                helper={`${payout.opportunityId.returnSchedule.replaceAll('_', ' ').toLowerCase()} returns`}
              />
              <Metric
                label="Projected ROI"
                value={`${payout.opportunityId.projectedReturnRatePercent}%`}
                helper={`Monthly for ${payout.ownershipId.units} units: ${money((payout.opportunityId.projectedMonthlyProfitMinorUnits ?? Math.round(payout.opportunityId.projectedProfitMinorUnits / Math.max(1, payout.opportunityId.durationMonths))) * payout.ownershipId.units)}`}
              />
              <Metric
                label="Member profit rollover"
                value={
                  payout.opportunityId.rolloverAllowed ? 'Member choice enabled' : 'Not offered'
                }
                helper={
                  payout.opportunityId.rolloverCompoundsReturns
                    ? 'Legacy setting: returns compound into capital'
                    : 'Members who opt in have approved profit added to their contribution'
                }
              />
            </div>
          </Section>
          <Section title="Ownership and maturity">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Metric label="Units acquired" value={String(payout.ownershipId.units)} />
              <Metric label="Original principal" value={money(payout.principalMinorUnits)} />
              <Metric
                label="Final capital"
                value={money(payout.ownershipId.investmentCapitalMinorUnits)}
              />
              <Metric label="Accrued return" value={money(payout.returnMinorUnits)} />
              <Metric
                label="Capital amount to return"
                value={money(payout.actualPayoutMinorUnits ?? payout.totalPayoutMinorUnits)}
                helper={
                  payout.actualPayoutMinorUnits == null
                    ? 'Calculated capital amount'
                    : `Override saved · calculated ${money(payout.totalPayoutMinorUnits)}`
                }
              />
              <Metric
                label="Time held"
                value={`${payout.ownershipId.cyclesAccrued} monthly cycles`}
                helper={`${date(payout.ownershipId.createdAt)} – ${date(payout.ownershipId.completedAt ?? payout.ownershipId.maturityAt)}`}
              />
            </div>
          </Section>
          <Section title="Monthly accrual evidence">
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40">
                  <tr>
                    {[
                      'Cycle',
                      'Scheduled',
                      'Opening capital',
                      'Return',
                      'Closing capital',
                      'Treatment',
                    ].map((label) => (
                      <th key={label} className="px-3 py-3">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {accruals.map((item) => (
                    <tr key={item._id}>
                      <td className="px-3 py-3">{item.cycleNumber}</td>
                      <td className="px-3 py-3">{date(item.scheduledFor)}</td>
                      <td className="px-3 py-3">{money(item.principalBeforeMinorUnits)}</td>
                      <td className="px-3 py-3 text-brand">{money(item.returnMinorUnits)}</td>
                      <td className="px-3 py-3">{money(item.principalAfterMinorUnits)}</td>
                      <td className="px-3 py-3">
                        {item.rolledOver ? 'Rolled over' : item.status.replaceAll('_', ' ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
          {reviewable && (
            <Section title="Admin decision">
              <div className="mb-4 rounded-xl bg-muted/40 p-4">
                <label className="text-sm font-semibold">Exact capital amount to return</label>
                <p className="mt-1 text-xs text-muted-foreground">
                  Enter the exact amount. A super admin can approve and credit it directly.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={actualAmount}
                    onChange={(event) => setActualAmount(event.target.value)}
                    className="h-11 min-w-48 rounded-xl border bg-background px-3 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => void saveActualAmount()}
                    className="h-11 rounded-xl border px-4 text-sm font-semibold hover:bg-background"
                  >
                    Save for later
                  </button>
                </div>
              </div>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Optional approval note; required when rejecting"
                className="min-h-24 w-full rounded-xl border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-brand"
              />
              {isSuperAdmin ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <button
                    disabled={busy}
                    onClick={() => void review('REJECTED')}
                    className="h-11 rounded-xl border font-semibold text-red-500 disabled:opacity-50"
                  >
                    {reviewAction === 'REJECTED' ? (
                      <ActionPending label="Rejecting…" />
                    ) : (
                      'Reject payout'
                    )}
                  </button>
                  <button
                    disabled={
                      busy ||
                      !Number.isSafeInteger(Math.round(Number(actualAmount) * 100)) ||
                      actualAmount.trim() === '' ||
                      Number(actualAmount) < 0
                    }
                    onClick={() => void review('APPROVED', Number(actualAmount))}
                    className="h-11 rounded-xl bg-brand font-semibold text-brand-foreground disabled:opacity-50"
                  >
                    {reviewAction === 'APPROVED' ? (
                      <ActionPending label="Approving payout…" />
                    ) : (
                      'Approve and return principal'
                    )}
                  </button>
                </div>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground">
                  A super administrator can approve and credit this return.
                </p>
              )}
            </Section>
          )}
        </div>
      </aside>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-background p-5">
      <h3 className="mb-4 font-sans text-lg font-semibold">{title}</h3>
      {children}
    </section>
  );
}
function Metric({ label, value, helper }: { label: string; value: string; helper?: string }) {
  return (
    <div className="rounded-xl bg-muted/40 p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 font-semibold capitalize">{value}</p>
      {helper && <p className="mt-1 text-xs text-muted-foreground">{helper}</p>}
    </div>
  );
}
