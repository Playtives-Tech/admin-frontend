'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { MdChevronLeft, MdChevronRight, MdClose, MdVisibility } from 'react-icons/md';
import { ArrowLeft } from 'lucide-react';
import { notify } from '@/lib/notify';
import { useAuth } from '@/components/providers/auth-provider';
import { type AdminDateRange } from '@/lib/date-range';
import {
  distributionBatchService,
  type DistributionBatch,
  type DistributionBatchDetail,
  type DistributionOpportunity,
} from '@/lib/services/distribution-batch-service';
import { PayoutOpportunityGroups, type PayoutGroupRow } from './payout-opportunity-groups';
import { GroupPayoutCard } from './group-payout-card';

const money = (value: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(value / 100);
const date = (value: string) =>
  new Date(value).toLocaleDateString('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' });
const percentage = (value: number) => `${Number(value.toFixed(2))}%`;
const opportunityTerms = (opportunity: DistributionBatch['opportunityId']) => {
  const durationMonths =
    opportunity.durationMonths ??
    (opportunity.durationUnit === 'MONTHS'
      ? opportunity.durationValue
      : opportunity.durationUnit === 'YEARS' && opportunity.durationValue
        ? opportunity.durationValue * 12
        : null);
  const monthly = opportunity.returnSchedule === 'MONTHLY';
  const minimum = opportunity.equivalentProjectedMinimumPercentage;
  const maximum = opportunity.equivalentProjectedMaximumPercentage;
  const equivalent = opportunity.equivalentProjectedPercentage;
  const monthlyRate =
    monthly &&
    durationMonths &&
    durationMonths > 0 &&
    opportunity.projectedReturnRatePercent != null
      ? opportunity.projectedReturnRatePercent / durationMonths
      : null;
  const monthlyRateLabel = !monthly
    ? 'Not a monthly schedule'
    : minimum != null && maximum != null
      ? `${percentage(minimum)}–${percentage(maximum)}`
      : equivalent != null
        ? percentage(equivalent)
        : monthlyRate != null
          ? percentage(monthlyRate)
          : 'Not specified';
  const rateNote = !monthly
    ? undefined
    : minimum != null || equivalent != null
      ? 'Equivalent of the projected monthly distribution per unit. Actual profit may differ.'
      : opportunity.projectedReturnRatePercent != null && monthlyRate != null
        ? `Simple monthly equivalent of ${percentage(opportunity.projectedReturnRatePercent)} projected over the full term. Actual profit may differ.`
        : undefined;
  return { durationMonths, monthlyRateLabel, rateNote };
};

export function MonthlyDistributionPanel({ range }: { range: AdminDateRange }): React.JSX.Element {
  const [items, setItems] = useState<DistributionBatch[]>([]);
  const [selectedOpportunity, setSelectedOpportunity] = useState<PayoutGroupRow | null>(null);
  const [groups, setGroups] = useState<DistributionOpportunity[]>([]);
  const [groupPage, setGroupPage] = useState(1);
  const [groupTotal, setGroupTotal] = useState(0);
  const [groupPages, setGroupPages] = useState(1);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [groupRefresh, setGroupRefresh] = useState(0);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [loadedListKey, setLoadedListKey] = useState<string | null>(null);
  const [listError, setListError] = useState('');
  const [loadedGroupKey, setLoadedGroupKey] = useState<string | null>(null);
  const listRequest = useRef(0);
  const [detail, setDetail] = useState<DistributionBatchDetail>();
  const [shareBatchId, setShareBatchId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const listKey = JSON.stringify([range, page, selectedOpportunity?.id]);
  const groupKey = JSON.stringify([range, groupPage, groupRefresh]);
  const listReady = !loadingBatches && loadedListKey === listKey;
  const groupReady = !loadingGroups && loadedGroupKey === groupKey;
  const load = useCallback(async () => {
    const request = ++listRequest.current;
    setLoadingBatches(true);
    setListError('');
    try {
      const response = await distributionBatchService.list(
        undefined,
        range,
        page,
        20,
        selectedOpportunity?.id,
      );
      if (request !== listRequest.current) return;
      setItems(response.items);
      setTotalItems(response.pagination.totalItems);
      setTotalPages(response.pagination.totalPages);
      setLoadedListKey(listKey);
    } catch (error) {
      if (request !== listRequest.current) return;
      setItems([]);
      setTotalItems(0);
      setTotalPages(1);
      setLoadedListKey(listKey);
      setListError('Could not load monthly distributions.');
      notify.error(error instanceof Error ? error.message : 'Could not load monthly distributions');
    } finally {
      if (request === listRequest.current) setLoadingBatches(false);
    }
  }, [page, range, selectedOpportunity?.id, listKey]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(
    () => () => {
      listRequest.current += 1;
    },
    [],
  );
  useEffect(() => {
    setPage(1);
    setGroupPage(1);
  }, [range]);
  useEffect(() => {
    let active = true;
    setLoadingGroups(true);
    void distributionBatchService
      .opportunities(range, groupPage)
      .then((response) => {
        if (!active) return;
        setGroups(response.items);
        setGroupTotal(response.pagination.totalItems);
        setGroupPages(response.pagination.totalPages);
        setGroupPage(response.pagination.page);
        setLoadedGroupKey(groupKey);
      })
      .catch(() => {
        if (active) {
          setGroups([]);
          setGroupTotal(0);
          setGroupPages(1);
          setLoadedGroupKey(groupKey);
          notify.error('Could not load monthly earnings summary');
        }
      })
      .finally(() => {
        if (active) setLoadingGroups(false);
      });
    return () => {
      active = false;
    };
  }, [range, groupPage, groupRefresh, groupKey]);
  const open = async (id: string) => {
    setLoading(true);
    setDetail(undefined);
    try {
      setDetail(await distributionBatchService.get(id));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not load distribution');
    } finally {
      setLoading(false);
    }
  };
  return (
    <section className="space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand">Monthly earnings</p>
        <h2 className="mt-1 font-sans text-base font-semibold">Actual distribution review</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Enter the actual monthly amount, review member allocations, then approve each
          member&apos;s selected wallet payout or contribution rollover.
        </p>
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
          title="Monthly earnings"
          itemLabel="Cycles"
          participantLabel="Allocations"
          amountLabel="Approved earnings"
          rows={(groupReady ? groups : []).map((group) => ({
            id: group.opportunityId,
            title: group.title,
            itemCount: group.batchCount,
            participantCount: group.ownershipCount,
            pendingCount: group.pendingCount,
            approvedCount: group.approvedCount,
            amountMinorUnits: group.approvedMinorUnits,
          }))}
          page={groupPage}
          totalPages={groupPages}
          totalItems={groupReady ? groupTotal : 0}
          loading={!groupReady}
          onPageChange={setGroupPage}
          onOpen={(row) => {
            setSelectedOpportunity(row);
            setLoadedListKey(null);
            setPage(1);
          }}
        />
      )}
      {selectedOpportunity ? (
        <div className="app-surface overflow-x-auto rounded-2xl border">
          <table className="w-full text-left text-xs">
            <thead className="border-b bg-muted/30">
              <tr>
                {[
                  'Opportunity',
                  'Due date',
                  'Cycle',
                  'Members',
                  'Actual amount',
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
              {listReady &&
                items.map((item) => (
                  <tr key={item._id}>
                    <td className="px-4 py-3 font-medium">{item.opportunityId.title}</td>
                    <td className="px-4 py-3">{date(item.scheduledFor)}</td>
                    <td className="px-4 py-3 tabular-nums">{item.cycleNumber}</td>
                    <td className="px-4 py-3 tabular-nums">{item.ownershipCount}</td>
                    <td className="px-4 py-3 tabular-nums text-brand">
                      {item.status === 'AWAITING_AMOUNT'
                        ? 'Awaiting amount'
                        : money(item.totalActualReturnMinorUnits)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">
                        {item.status === 'READY_FOR_APPROVAL'
                          ? 'Needs approval'
                          : item.status === 'AWAITING_AMOUNT'
                            ? 'Needs amount'
                            : item.status.replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {item.status === 'APPROVED' ? (
                        <button
                          type="button"
                          onClick={() => setShareBatchId(item._id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-brand/25 bg-brand/5 px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand/10"
                        >
                          Export payout card
                        </button>
                      ) : (
                        <button
                          onClick={() => void open(item._id)}
                          disabled={loading}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
                        >
                          <MdVisibility /> {item.status === 'REJECTED' ? 'View' : 'Review'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              {!listReady ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted-foreground">
                    Loading monthly distributions…
                  </td>
                </tr>
              ) : listError ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-red-600">
                    {listError}
                  </td>
                </tr>
              ) : (
                !items.length && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      No monthly distributions are due in this period.
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t p-4 text-xs text-muted-foreground">
            <span>
              {listReady && totalItems
                ? `Showing ${(page - 1) * 20 + 1}–${Math.min(page * 20, totalItems)} of ${totalItems}`
                : listReady
                  ? 'No monthly distributions'
                  : 'Loading…'}
            </span>
            <div className="flex items-center gap-2">
              <span>
                Page {page} of {listReady ? totalPages : '…'}
              </span>
              <button
                disabled={!listReady || page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="grid size-8 place-items-center rounded-lg border disabled:opacity-40"
              >
                <MdChevronLeft />
              </button>
              <button
                disabled={!listReady || page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="grid size-8 place-items-center rounded-lg border disabled:opacity-40"
              >
                <MdChevronRight />
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {detail && (
        <DistributionDrawer
          detail={detail}
          close={() => setDetail(undefined)}
          updateDetail={(updated) => {
            setDetail(updated);
            void load();
            setGroupRefresh((current) => current + 1);
          }}
          refresh={async () => {
            await load();
            setGroupRefresh((current) => current + 1);
            setDetail(undefined);
          }}
        />
      )}
      {shareBatchId ? (
        <GroupPayoutCard batchId={shareBatchId} onClose={() => setShareBatchId(null)} />
      ) : null}
    </section>
  );
}

function Term({ label, value, helper }: { label: string; value: string; helper?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-semibold text-foreground">{value}</p>
      {helper && <p className="mt-1 text-xs leading-5 text-muted-foreground">{helper}</p>}
    </div>
  );
}

function DistributionDrawer({
  detail,
  close,
  updateDetail,
  refresh,
}: {
  detail: DistributionBatchDetail;
  close: () => void;
  updateDetail: (updated: DistributionBatchDetail) => void;
  refresh: () => Promise<void>;
}) {
  const { user } = useAuth();
  const isSuperAdmin = user?.roles.includes('SUPER_ADMIN') ?? false;
  const canApprove = isSuperAdmin;
  const [method, setMethod] = useState<
    'RATE_PERCENT' | 'AMOUNT_PER_UNIT' | 'TOTAL_DISTRIBUTION_AMOUNT'
  >(
    detail.batch.inputMethod === 'MANUAL_ALLOCATION'
      ? 'AMOUNT_PER_UNIT'
      : (detail.batch.inputMethod ?? 'AMOUNT_PER_UNIT'),
  );
  const [amount, setAmount] = useState(
    detail.batch.inputMethod === 'TOTAL_DISTRIBUTION_AMOUNT'
      ? String((detail.batch.totalDistributionMinorUnits ?? 0) / 100)
      : detail.batch.actualAmountPerUnitMinorUnits
        ? String(detail.batch.actualAmountPerUnitMinorUnits / 100)
        : '',
  );
  const [rate, setRate] = useState(
    detail.batch.actualRatePercent ? String(detail.batch.actualRatePercent) : '',
  );
  const [manualReturns, setManualReturns] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      detail.allocations.map((item) => [
        item._id,
        String((item.grossReturnMinorUnits ?? item.returnMinorUnits) / 100),
      ]),
    ),
  );
  const [note, setNote] = useState(detail.batch.adminNote ?? '');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setManualReturns(
      Object.fromEntries(
        detail.allocations.map((item) => [
          item._id,
          String((item.grossReturnMinorUnits ?? item.returnMinorUnits) / 100),
        ]),
      ),
    );
  }, [detail]);
  const calculate = async () => {
    const value = Number(method === 'RATE_PERCENT' ? rate : amount);
    if (!Number.isFinite(value) || value < 0)
      return notify.error('Enter a valid actual distribution amount');
    setBusy(true);
    try {
      const updated = await distributionBatchService.setAmount(detail.batch, method, value);
      notify.success('Allocations calculated. Review the totals before approval.');
      updateDetail(updated);
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not calculate allocations');
    } finally {
      setBusy(false);
    }
  };
  const review = async (status: 'APPROVED' | 'REJECTED') => {
    if (status === 'REJECTED' && !note.trim()) return notify.error('Add a rejection note');
    if (
      status === 'APPROVED' &&
      !window.confirm(
        `Approve gross profit ${money(detail.batch.totalGrossReturnMinorUnits ?? detail.batch.totalActualReturnMinorUnits)}, deduction ${money(detail.batch.totalProfitDeductionMinorUnits ?? 0)} (${detail.batch.profitDeductionPercent ?? 0}%), and net member profit ${money(detail.batch.totalActualReturnMinorUnits)} across ${detail.allocations.length} members?`,
      )
    )
      return;
    setBusy(true);
    try {
      await distributionBatchService.review(detail.batch, status, note);
      notify.success(
        status === 'APPROVED' ? 'Monthly profits processed for members' : 'Distribution rejected',
      );
      await refresh();
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not review distribution');
    } finally {
      setBusy(false);
    }
  };
  const saveManualReturns = async () => {
    const allocations = detail.allocations.map((item) => ({
      accrualId: item._id,
      returnMinorUnits: Math.round(Number(manualReturns[item._id]) * 100),
    }));
    if (
      allocations.some(
        (item) => !Number.isFinite(item.returnMinorUnits) || item.returnMinorUnits < 0,
      )
    )
      return notify.error('Enter a valid actual return for every member');
    setBusy(true);
    try {
      const updated = await distributionBatchService.setManualAllocations(
        detail.batch,
        allocations,
      );
      notify.success(
        'Gross member returns saved. Review deductions and net amounts before approval.',
      );
      updateDetail(updated);
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not save custom returns');
    } finally {
      setBusy(false);
    }
  };
  const ready = detail.batch.status === 'READY_FOR_APPROVAL';
  const opportunity = detail.batch.opportunityId;
  const terms = opportunityTerms(opportunity);
  const editable = ['AWAITING_AMOUNT', 'READY_FOR_APPROVAL', 'REJECTED'].includes(
    detail.batch.status,
  );
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-sm">
      <aside className="h-full w-full max-w-3xl overflow-y-auto bg-background shadow-2xl">
        <header className="sticky top-0 z-10 flex items-start justify-between border-b bg-background/95 p-6 backdrop-blur">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand">
              Monthly distribution
            </p>
            <h2 className="mt-1 font-sans text-2xl font-semibold">
              {detail.batch.opportunityId.title}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Due {date(detail.batch.scheduledFor)} · cycle {detail.batch.cycleNumber}
            </p>
          </div>
          <button onClick={close} className="rounded-lg border p-2">
            <MdClose />
          </button>
        </header>
        <div className="space-y-6 p-6">
          <section
            aria-label="Opportunity terms"
            className="grid gap-3 rounded-2xl border bg-muted/20 p-4 sm:grid-cols-2"
          >
            <Term
              label="Projected monthly equivalent"
              value={terms.monthlyRateLabel}
              helper={terms.rateNote}
            />
            <Term
              label="Duration"
              value={
                opportunity.durationValue && opportunity.durationUnit
                  ? `${opportunity.durationValue} ${opportunity.durationUnit.toLowerCase()}`
                  : terms.durationMonths
                    ? `${terms.durationMonths} months`
                    : 'Open-ended / not specified'
              }
            />
            <Term
              label="Offer closes"
              value={
                opportunity.offerClosesAt
                  ? date(opportunity.offerClosesAt)
                  : opportunity.fundingDeadlineAt
                    ? `Funding deadline ${date(opportunity.fundingDeadlineAt)}`
                    : 'Not specified'
              }
            />
            <Term
              label="Return schedule"
              value={
                opportunity.returnSchedule === 'MONTHLY'
                  ? 'Monthly'
                  : opportunity.returnSchedule === 'YEARLY'
                    ? 'Yearly'
                    : opportunity.returnSchedule === 'AT_MATURITY'
                      ? 'At maturity'
                      : 'Not specified'
              }
              helper={
                opportunity.profitDeductionPercent
                  ? `${percentage(opportunity.profitDeductionPercent)} deduction from gross realised profit`
                  : undefined
              }
            />
          </section>
          <section className="rounded-2xl border p-5">
            <h3 className="font-sans text-lg font-semibold">Set actual monthly earnings</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Projected figures are disclosures only. Enter a realised rate, amount per unit, or one
              total amount to share across the opportunity’s economic units.
            </p>
            {editable && (
              <div className="mt-4 grid gap-3 sm:grid-cols-[220px_1fr_auto]">
                <select
                  value={method}
                  onChange={(event) => setMethod(event.target.value as typeof method)}
                  className="rounded-xl border bg-background px-3 py-2.5 text-sm"
                >
                  <option value="AMOUNT_PER_UNIT">Actual amount per unit</option>
                  <option value="RATE_PERCENT">Actual rate on capital</option>
                  <option value="TOTAL_DISTRIBUTION_AMOUNT">Total amount to distribute</option>
                </select>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={method === 'RATE_PERCENT' ? rate : amount}
                  onChange={(event) =>
                    method === 'RATE_PERCENT'
                      ? setRate(event.target.value)
                      : setAmount(event.target.value)
                  }
                  placeholder={
                    method === 'RATE_PERCENT'
                      ? 'e.g. 3.5%'
                      : method === 'TOTAL_DISTRIBUTION_AMOUNT'
                        ? 'e.g. ₦3,000,000'
                        : 'e.g. ₦71,428.57'
                  }
                  className="rounded-xl border bg-background px-3 py-2.5 text-sm"
                />
                <button
                  disabled={busy}
                  onClick={() => void calculate()}
                  className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground disabled:opacity-50"
                >
                  Calculate allocations
                </button>
              </div>
            )}
          </section>
          <section className="rounded-2xl border">
            <div className="border-b p-5">
              <h3 className="font-sans text-lg font-semibold">Member allocation preview</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Enter gross realised profit before the opportunity deduction. A member-specific rate
                replaces the batch rate for percentage calculations. Review each deduction and net
                amount before approval.
              </p>
              {detail.batch.status !== 'AWAITING_AMOUNT' && (
                <p className="mt-2 text-sm font-semibold text-brand">
                  Gross{' '}
                  {money(
                    detail.batch.totalGrossReturnMinorUnits ??
                      detail.batch.totalActualReturnMinorUnits,
                  )}{' '}
                  − deduction {money(detail.batch.totalProfitDeductionMinorUnits ?? 0)} (
                  {detail.batch.profitDeductionPercent ?? 0}%) = net member profit{' '}
                  {money(detail.batch.totalActualReturnMinorUnits)}
                </p>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/30">
                  <tr>
                    {[
                      'Member',
                      'Units',
                      'Opening capital',
                      'Member rate',
                      'Gross return',
                      'Deduction',
                      'Net profit',
                      'Profit treatment',
                      'Closing capital',
                    ].map((label) => (
                      <th key={label} className="px-4 py-3 font-semibold text-muted-foreground">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {detail.allocations.map((item) => {
                    const compounds =
                      item.ownershipId.rolloverElection === 'COMPOUND' ||
                      (item.ownershipId.rolloverElection == null &&
                        item.ownershipId.rolloverCompoundsReturns);
                    return (
                      <tr key={item._id}>
                        <td className="px-4 py-3">
                          <p className="font-medium">{item.userId.name}</p>
                          <p className="text-xs text-muted-foreground">{item.userId.email}</p>
                        </td>
                        <td className="px-4 py-3">{item.ownershipId.units}</td>
                        <td className="px-4 py-3">{money(item.principalBeforeMinorUnits)}</td>
                        <td className="px-4 py-3 text-xs">
                          {item.ownershipId.returnRateOverridePercent == null
                            ? 'Opportunity rate'
                            : `${item.ownershipId.returnRateOverridePercent}% · custom`}
                        </td>
                        <td className="px-4 py-3 text-brand">
                          {editable ? (
                            <input
                              aria-label={`Actual return for ${item.userId.name}`}
                              type="number"
                              min="0"
                              step="0.01"
                              value={manualReturns[item._id] ?? ''}
                              onChange={(event) =>
                                setManualReturns((current) => ({
                                  ...current,
                                  [item._id]: event.target.value,
                                }))
                              }
                              className="w-32 rounded-lg border bg-background px-2 py-1.5 text-sm text-foreground"
                            />
                          ) : (
                            money(item.grossReturnMinorUnits ?? item.returnMinorUnits)
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {money(item.profitDeductionMinorUnits ?? 0)}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-brand">
                          {money(item.returnMinorUnits)}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold">
                          {compounds ? 'Roll into contribution' : 'Pay to wallet'}
                        </td>
                        <td className="px-4 py-3">
                          {ready ? money(item.principalAfterMinorUnits) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {editable && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4">
                <p className="text-xs text-muted-foreground">
                  Enter each member’s gross profit; the deduction is applied before wallet credit or
                  rollover.
                </p>
                <button
                  disabled={busy}
                  onClick={() => void saveManualReturns()}
                  className="rounded-xl border px-4 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-50"
                >
                  Save custom returns
                </button>
              </div>
            )}
          </section>
          {ready && isSuperAdmin && (
            <section className="rounded-2xl border p-5">
              <label className="text-sm font-semibold">Admin note</label>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Optional approval note; required when rejecting"
                className="mt-2 min-h-24 w-full rounded-xl border bg-background p-3 text-sm"
              />
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  disabled={busy}
                  onClick={() => void review('REJECTED')}
                  className="h-11 rounded-xl border font-semibold text-red-500 disabled:opacity-50"
                >
                  Reject distribution
                </button>
                <button
                  disabled={busy || !canApprove}
                  onClick={() => void review('APPROVED')}
                  className="h-11 rounded-xl bg-brand font-semibold text-brand-foreground disabled:opacity-50"
                >
                  Approve and credit earnings
                </button>
              </div>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}
