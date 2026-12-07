'use client';

import { useCallback, useEffect, useState } from 'react';
import { Banknote, Calculator, Rows3, ShieldCheck } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/shell';
import { ListPagination, usePageSlice } from '@/components/dashboard/list-pagination';
import { SectionLinks } from '@/components/dashboard/section-links';
import { api, downloadApiFile } from '@/lib/api';
import { notify } from '@/lib/notify';

type RevenueReport = {
  currency: 'NGN';
  status: 'STAGED_READ_ONLY';
  range: { from: string; to: string };
  totals: Record<string, number>;
  accounting: {
    recognizedRevenueMinorUnits: null;
    unrestrictedCashMinorUnits: null;
    contributionMarginMinorUnits: null;
    netProfitMinorUnits: null;
    note: string;
  };
  counts: {
    allocations: number;
    verifiedReceipts: number;
    approvedSettlements: number;
    postedJournals: number;
  };
  opportunities: Array<{ id: string; title: string; category: string }>;
  allocations: Array<{
    id: string;
    opportunityId: string;
    createdAt: string;
    orderId: string;
    status: string;
    capitalMinorUnits: number;
    feeMinorUnits: number;
  }>;
  receipts: Array<{
    id: string;
    opportunityId: string;
    receivedAt: string;
    externalReference: string;
    status: string;
    incomeMinorUnits: number;
    principalMinorUnits: number;
  }>;
  settlements: Array<{
    id: string;
    opportunityId: string;
    createdAt: string;
    receiptId: string;
    status: string;
    companyRecurringFeeMinorUnits: number;
  }>;
  journals: Array<{
    id: string;
    opportunityId: string;
    createdAt: string;
    reference: string;
    status: string;
    debitMinorUnits: number;
  }>;
  issues: Array<{ type: string; reference: string; detail: string }>;
};
type Scenario = {
  projectionOnly: true;
  persisted: false;
  currency: string;
  pricingVersion: number;
  projectedCompanyIncomePerPeriodMinorUnits: number;
  projectedFleetCompanyIncomePerPeriodMinorUnits: number;
  projectedMemberIncomePerPeriodMinorUnits: number;
  projectedUpfrontCompanyFeesMinorUnits: number;
  breakEvenFleetCountBeforeOtherCosts: number | null;
  note: string;
};

const money = (minor = 0) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
  }).format(minor / 100);
const watDate = (value: Date) => value.toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
const today = () => watDate(new Date());
const initialFrom = () => watDate(new Date(Date.now() - 90 * 86400000));

export default function RevenuePage(): React.JSX.Element {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(today);
  const [opportunityId, setOpportunityId] = useState('');
  const [category, setCategory] = useState('');
  const [recordType, setRecordType] = useState('ALL');
  const [recordStatus, setRecordStatus] = useState('ALL');
  const [report, setReport] = useState<RevenueReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [scenarioBusy, setScenarioBusy] = useState(false);
  const [grossIncomeNaira, setGrossIncomeNaira] = useState('4000000');
  const [expensesNaira, setExpensesNaira] = useState('0');
  const [reserveNaira, setReserveNaira] = useState('0');
  const [monthlyOverheadNaira, setMonthlyOverheadNaira] = useState('3000000');
  const [fleetCount, setFleetCount] = useState(1);
  const params = new URLSearchParams({ from, to });
  if (opportunityId) params.set('opportunityId', opportunityId);
  if (category) params.set('category', category);
  const query = params.toString();
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReport(await api<RevenueReport>(`/v1/admin/pfre-revenue?${query}`));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not load revenue report');
    } finally {
      setLoading(false);
    }
  }, [query]);
  useEffect(() => {
    void load();
  }, [load]);
  const exportReport = async () => {
    setExporting(true);
    try {
      await downloadApiFile(`/v1/admin/pfre-revenue/export.csv?${query}`, 'pfre-revenue.csv');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not export report');
    } finally {
      setExporting(false);
    }
  };
  const previewScenario = async () => {
    if (!opportunityId) {
      notify.error('Select an opportunity first');
      return;
    }
    setScenarioBusy(true);
    try {
      setScenario(
        await api<Scenario>(
          `/v1/admin/pfre-revenue/opportunities/${opportunityId}/scenarios/preview`,
          {
            method: 'POST',
            body: JSON.stringify({
              grossIncomeNaira,
              expensesNaira,
              reserveNaira,
              monthlyOverheadNaira,
              fleetCount,
            }),
          },
        ),
      );
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not preview scenario');
    } finally {
      setScenarioBusy(false);
    }
  };
  const t = report?.totals;
  const opportunityNames = new Map(report?.opportunities.map((item) => [item.id, item.title]));
  const allStatuses = [
    ...new Set([
      ...(report?.allocations.map((item) => item.status) ?? []),
      ...(report?.receipts.map((item) => item.status) ?? []),
      ...(report?.settlements.map((item) => item.status) ?? []),
      ...(report?.journals.map((item) => item.status) ?? []),
    ]),
  ];
  const records = report
    ? [
        ...report.allocations.map((item) => ({
          id: item.id,
          type: 'Allocation',
          opportunityId: item.opportunityId,
          date: item.createdAt,
          reference: item.orderId,
          status: item.status,
          amount: item.capitalMinorUnits + item.feeMinorUnits,
        })),
        ...report.receipts.map((item) => ({
          id: item.id,
          type: 'Receipt',
          opportunityId: item.opportunityId,
          date: item.receivedAt,
          reference: item.externalReference,
          status: item.status,
          amount: item.incomeMinorUnits + item.principalMinorUnits,
        })),
        ...report.settlements.map((item) => ({
          id: item.id,
          type: 'Settlement',
          opportunityId: item.opportunityId,
          date: item.createdAt,
          reference: item.receiptId,
          status: item.status,
          amount: item.companyRecurringFeeMinorUnits,
        })),
        ...report.journals.map((item) => ({
          id: item.id,
          type: 'Journal',
          opportunityId: item.opportunityId,
          date: item.createdAt,
          reference: item.reference,
          status: item.status,
          amount: item.debitMinorUnits,
        })),
      ]
        .filter(
          (item) =>
            (recordType === 'ALL' || item.type === recordType) &&
            (recordStatus === 'ALL' || item.status === recordStatus),
        )
        .sort((a, b) => b.date.localeCompare(a.date))
    : [];
  const recordPagination = usePageSlice(records, 20, `${query}:${recordType}:${recordStatus}`);
  const cards = [
    [
      'Upfront fees collected',
      t?.upfrontFeeCollectedMinorUnits,
      'Cash captured; recognition pending',
    ],
    ['Upfront fees refunded', t?.upfrontFeeRefundedMinorUnits, 'Returned to members'],
    ['Actual income received', t?.confirmedIncomeReceivedMinorUnits, 'Verified external receipts'],
    [
      'Recurring company fees allocated',
      t?.companyRecurringFeeAllocatedMinorUnits,
      'Approved settlement allocation',
    ],
    [
      'Company equity allocated',
      t?.companyEquityAllocatedMinorUnits,
      'Approved settlement allocation',
    ],
    [
      'Company spread allocated',
      t?.companySpreadAllocatedMinorUnits,
      'Approved settlement allocation',
    ],
    ['Restricted reserves', t?.restrictedReserveMinorUnits, 'Excluded from revenue'],
    ['Recorded expenses', t?.expenseAllocatedMinorUnits, 'Cost data may be incomplete'],
  ] as const;
  return (
    <DashboardShell
      title="Revenue & Profitability"
      description="Read-only PFRE finance report and scenario preview"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <SectionLinks
          items={[
            { id: 'finance-overview', label: 'Overview', icon: Banknote },
            { id: 'reconciliation', label: 'Reconciliation', icon: ShieldCheck },
            { id: 'source-records', label: 'Records', icon: Rows3 },
            { id: 'scenario', label: 'Scenario', icon: Calculator },
          ]}
        />
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Staged finance view. PFRE payout processing remains closed. Allocated amounts are not
          recognized revenue or completed payments.
        </div>
        <section className="rounded-xl border bg-background p-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm font-medium">
              From
              <input
                aria-label="From date"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="mt-1 block rounded-lg border bg-background p-2"
              />
            </label>
            <label className="text-sm font-medium">
              To
              <input
                aria-label="To date"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="mt-1 block rounded-lg border bg-background p-2"
              />
            </label>
            <label className="min-w-52 flex-1 text-sm font-medium">
              Opportunity
              <select
                aria-label="Opportunity"
                value={opportunityId}
                onChange={(e) => {
                  setOpportunityId(e.target.value);
                  setScenario(null);
                }}
                className="mt-1 block w-full rounded-lg border bg-background p-2"
              >
                <option value="">All opportunities</option>
                {report?.opportunities.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-40 text-sm font-medium">
              Category
              <select
                aria-label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 block w-full rounded-lg border bg-background p-2"
              >
                <option value="">All categories</option>
                {[...new Set(report?.opportunities.map((item) => item.category) ?? [])].map(
                  (item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ),
                )}
              </select>
            </label>
            <button
              type="button"
              onClick={() => void exportReport()}
              disabled={exporting || loading}
              className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
          </div>
        </section>
        {loading && !report ? (
          <p className="text-sm text-muted-foreground">Loading report…</p>
        ) : null}
        {report && (
          <>
            <section
              id="finance-overview"
              className="grid scroll-mt-24 gap-3 sm:grid-cols-2 xl:grid-cols-4"
            >
              {cards.map(([label, value, note]) => (
                <div key={label} className="rounded-xl border bg-background p-4">
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="mt-2 text-xl font-semibold">{money(value)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{note}</p>
                </div>
              ))}
            </section>
            <section className="grid gap-3 sm:grid-cols-3">
              {[
                ['Member income allocated', t?.memberIncomeAllocatedMinorUnits],
                ['Principal received', t?.principalReceivedMinorUnits],
                ['Member principal allocated', t?.memberPrincipalAllocatedMinorUnits],
                ['Other holder income allocated', t?.otherHolderIncomeAllocatedMinorUnits],
                ['Noncompany fees allocated', t?.thirdPartyFeeAllocatedMinorUnits],
                ['Tax allocated', t?.taxAllocatedMinorUnits],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-xl border bg-background p-4">
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="mt-2 text-lg font-semibold">{money(Number(value))}</p>
                </div>
              ))}
            </section>
            <section id="reconciliation" className="scroll-mt-24 rounded-2xl border bg-card p-5">
              <h2 className="text-lg font-semibold">Reconciliation</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {report.counts.verifiedReceipts} verified receipts ·{' '}
                {report.counts.approvedSettlements} approved settlements ·{' '}
                {report.counts.postedJournals} posted journals
              </p>
              {report.issues.length ? (
                <ul className="mt-3 space-y-2">
                  {report.issues.map((issue, index) => (
                    <li
                      key={`${issue.type}-${issue.reference}-${index}`}
                      className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm"
                    >
                      <strong>{issue.type.replaceAll('_', ' ')}</strong> · {issue.reference}
                      <p>{issue.detail}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-brand">
                  No discrepancies detected in these staged records.
                </p>
              )}
            </section>
            <section id="source-records" className="scroll-mt-24 rounded-2xl border bg-card p-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Source records</h2>
                  <p className="text-xs text-muted-foreground">
                    Amounts retain their source meaning; journal debits and settlement company fee
                    allocations are not additional cash.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="text-xs font-medium">
                    Type
                    <select
                      aria-label="Record type"
                      value={recordType}
                      onChange={(e) => setRecordType(e.target.value)}
                      className="mt-1 block rounded-lg border bg-background p-2 text-sm"
                    >
                      <option value="ALL">All</option>
                      {['Allocation', 'Receipt', 'Settlement', 'Journal'].map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-medium">
                    Status
                    <select
                      aria-label="Record status"
                      value={recordStatus}
                      onChange={(e) => setRecordStatus(e.target.value)}
                      className="mt-1 block rounded-lg border bg-background p-2 text-sm"
                    >
                      <option value="ALL">All</option>
                      {allStatuses.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-muted/50 text-xs text-muted-foreground">
                    <tr>
                      <th className="p-3">Date (WAT)</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Opportunity</th>
                      <th className="p-3">Reference</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Source amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recordPagination.pageItems.map((item) => (
                      <tr key={`${item.type}-${item.id}`} className="border-t">
                        <td className="whitespace-nowrap p-3">
                          {new Date(item.date).toLocaleDateString('en-NG', {
                            timeZone: 'Africa/Lagos',
                          })}
                        </td>
                        <td className="p-3">{item.type}</td>
                        <td className="p-3">
                          {opportunityNames.get(item.opportunityId) ?? item.opportunityId}
                        </td>
                        <td className="break-all p-3">{item.reference}</td>
                        <td className="p-3">{item.status.replaceAll('_', ' ')}</td>
                        <td className="whitespace-nowrap p-3 text-right">{money(item.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {records.length === 0 && (
                  <p className="p-4 text-sm text-muted-foreground">
                    No matching records in this range.
                  </p>
                )}
              </div>
              <ListPagination {...recordPagination} onPageChange={recordPagination.setPage} />
            </section>
            <p className="text-sm text-muted-foreground">{report.accounting.note}</p>
          </>
        )}
        <section id="scenario" className="scroll-mt-24 rounded-2xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Scenario preview</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Uses the selected opportunity’s pricing version. Preview only; no published terms or
            ledger records change.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ['Gross income (₦)', grossIncomeNaira, setGrossIncomeNaira],
              ['Expenses (₦)', expensesNaira, setExpensesNaira],
              ['Reserve (₦)', reserveNaira, setReserveNaira],
              ['Monthly overhead (₦)', monthlyOverheadNaira, setMonthlyOverheadNaira],
            ].map(([label, value, setter]) => (
              <label key={label as string} className="text-sm font-medium">
                {label as string}
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={value as string}
                  onChange={(e) => (setter as (v: string) => void)(e.target.value)}
                  className="mt-1 block w-full rounded-lg border bg-background p-2"
                />
              </label>
            ))}
            <label className="text-sm font-medium">
              Fleet count
              <input
                type="number"
                min="1"
                max="10000"
                value={fleetCount}
                onChange={(e) => setFleetCount(Number(e.target.value))}
                className="mt-1 block w-full rounded-lg border bg-background p-2"
              />
            </label>
          </div>
          <button
            type="button"
            onClick={() => void previewScenario()}
            disabled={scenarioBusy || !opportunityId}
            className="mt-4 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-50"
          >
            {scenarioBusy ? 'Calculating…' : 'Preview scenario'}
          </button>
          {scenario && (
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-sm text-muted-foreground">Company income per period</p>
                <p className="font-semibold">
                  {money(scenario.projectedCompanyIncomePerPeriodMinorUnits)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Fleet company income per period</p>
                <p className="font-semibold">
                  {money(scenario.projectedFleetCompanyIncomePerPeriodMinorUnits)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Fleet to cover selected overhead</p>
                <p className="font-semibold">
                  {scenario.breakEvenFleetCountBeforeOtherCosts ?? 'Not available'}
                </p>
              </div>
              <p className="text-xs text-muted-foreground sm:col-span-3">
                Pricing version {scenario.pricingVersion}. {scenario.note}
              </p>
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
