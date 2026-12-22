'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, FileBarChart2, Printer } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/shell';
import { api } from '@/lib/api';
import { notify } from '@/lib/notify';
import { MemberBreakdown } from './member-breakdown';
import { MemberGrowth } from './member-growth';
import { MetricDetail } from './metric-detail';
import { AnnualMetric, AnnualReport, money } from './types';

const sections: Array<{ key: AnnualMetric['section']; title: string; subtitle: string }> = [
  { key: 'cash', title: 'Cash movements', subtitle: 'Wallet funding and withdrawals' },
  { key: 'ownership', title: 'Ownership capital', subtitle: 'Purchases and capital returns' },
  { key: 'earnings', title: 'Member earnings', subtitle: 'Paid and rolled returns' },
  {
    key: 'collective',
    title: 'Wealth Collectives',
    subtitle: 'Contributions, returns and results',
  },
  { key: 'pfre', title: 'PFRE receipts', subtitle: 'Verified receipt components' },
  { key: 'internal', title: 'Internal activity', subtitle: 'Excluded from external inflows' },
];

function currentLagosYear() {
  return Number(
    new Intl.DateTimeFormat('en-CA', { year: 'numeric', timeZone: 'Africa/Lagos' }).format(
      new Date(),
    ),
  );
}

function ReportSection({
  section,
  metrics,
  onSelect,
}: {
  section: (typeof sections)[number];
  metrics: AnnualMetric[];
  onSelect: (metric: AnnualMetric) => void;
}) {
  return (
    <section className="rounded-2xl border bg-background p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-1">
        <h2 className="text-sm font-semibold">{section.title}</h2>
        <p className="text-[11px] text-muted-foreground">{section.subtitle}</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map((metric) => (
          <button
            key={metric.key}
            type="button"
            onClick={() => onSelect(metric)}
            className="group min-w-0 rounded-xl border bg-muted/20 p-3 text-left transition-colors hover:border-brand/50 hover:bg-brand/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <span className="flex items-start justify-between gap-2 text-[11px] text-muted-foreground">
              <span>{metric.label}</span>
              <ArrowUpRight
                size={14}
                className="shrink-0 text-brand opacity-70 group-hover:opacity-100"
              />
            </span>
            <strong
              className="mt-1.5 block break-all text-base font-semibold tabular-nums"
              title={money(metric.amountMinorUnits)}
            >
              {money(metric.amountMinorUnits)}
            </strong>
            <span className="mt-1 block text-[10px] text-muted-foreground">
              {metric.count.toLocaleString()} records · View details
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export default function AnnualReportsPage() {
  const [year, setYear] = useState(currentLagosYear);
  const [report, setReport] = useState<AnnualReport | null>(null);
  const [selected, setSelected] = useState<AnnualMetric | null>(null);
  const [memberMonth, setMemberMonth] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api<AnnualReport>(`/v1/admin/annual-reports/${year}`)
      .then((value) => {
        if (active) setReport(value);
      })
      .catch((error) =>
        notify.error(error instanceof Error ? error.message : 'Could not load report'),
      )
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [year]);

  return (
    <DashboardShell title="Annual Reports" description="Yearly figures and source records.">
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 14mm;
          }
          body * {
            visibility: hidden !important;
          }
          #annual-print,
          #annual-print * {
            visibility: visible !important;
          }
          #annual-print {
            position: absolute;
            inset: 0 auto auto 0;
            width: 100%;
          }
          #annual-print button {
            border: 0;
            break-inside: avoid;
          }
          #annual-print section,
          #annual-print > div {
            break-inside: avoid;
          }
          .annual-print-hide {
            display: none !important;
          }
        }
      `}</style>
      <div id="annual-print" className="space-y-4">
        <div className="relative overflow-hidden rounded-2xl bg-emerald-950 px-5 py-5 text-white sm:px-6">
          <div className="pointer-events-none absolute -right-14 -top-24 size-64 rounded-full border-[42px] border-white/5" />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="rounded-xl bg-white/10 p-2.5">
                <FileBarChart2 size={20} />
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200">
                  Playtives · annual overview
                </p>
                <h2 className="mt-1 text-lg font-semibold">{year} report</h2>
                <p className="mt-0.5 text-xs text-emerald-100/75">
                  Calendar year · Lagos time · NGN
                </p>
              </div>
            </div>
            <div className="annual-print-hide flex flex-wrap items-center gap-2">
              {report && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
                >
                  <Printer size={14} /> Save PDF
                </button>
              )}
              <label className="text-xs">
                <span className="sr-only">Reporting year</span>
                <select
                  value={year}
                  onChange={(event) => {
                    setReport(null);
                    setLoading(true);
                    setYear(Number(event.target.value));
                  }}
                  className="rounded-lg border border-white/25 bg-emerald-900 px-3 py-1.5 text-white"
                >
                  {Array.from(
                    { length: Math.max(1, currentLagosYear() - 2020 + 1) },
                    (_, index) => currentLagosYear() - index,
                  ).map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="relative mt-4 flex items-center gap-2 border-t border-white/15 pt-3 text-[11px]">
            <span className="size-1.5 rounded-full bg-amber-300" />
            <span className="font-semibold text-amber-100">Draft</span>
            <span className="text-emerald-100/70">· Reconciliation pending</span>
          </div>
        </div>

        {loading && (
          <div className="rounded-xl border bg-background p-8 text-center text-xs text-muted-foreground">
            Loading report…
          </div>
        )}
        {report && (
          <>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
              {[
                ['Wallet deposits', report.headline.externalWalletDepositsMinorUnits],
                ['External capital', report.headline.externallyPaidOwnershipsMinorUnits],
                ['Withdrawals', report.headline.completedWithdrawalsMinorUnits],
                ['Capital returned', report.headline.principalReturnedMinorUnits],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0 rounded-xl border bg-background p-3.5">
                  <p className="text-[11px] text-muted-foreground">{label}</p>
                  <strong
                    className="mt-1 block break-all text-base font-semibold tabular-nums"
                    title={money(Number(value))}
                  >
                    {money(Number(value))}
                  </strong>
                </div>
              ))}
              <div className="min-w-0 rounded-xl border border-brand/20 bg-brand/5 p-3.5">
                <p className="text-[11px] text-muted-foreground">New members</p>
                <strong className="mt-1 block text-base font-semibold tabular-nums">
                  {report.members.registeredInYear.toLocaleString()}
                </strong>
              </div>
            </div>
            <MemberGrowth year={year} members={report.members} onSelect={setMemberMonth} />
            <div className="grid gap-4 2xl:grid-cols-2">
              {sections.map((section) => (
                <ReportSection
                  key={section.key}
                  section={section}
                  metrics={report.metrics.filter((metric) => metric.section === section.key)}
                  onSelect={setSelected}
                />
              ))}
            </div>
            <details className="rounded-xl border bg-background p-4 text-xs text-muted-foreground">
              <summary className="cursor-pointer font-semibold text-foreground">
                Report notes & limits
              </summary>
              <p className="mt-3">{report.definitions}</p>
              <ul className="mt-2 list-inside list-disc space-y-1">
                {report.issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </details>
            <p className="px-1 text-[10px] text-muted-foreground">
              Generated{' '}
              {new Date(report.generatedAt).toLocaleString('en-NG', { timeZone: 'Africa/Lagos' })} ·
              Draft management figures
            </p>
          </>
        )}
      </div>
      {selected && (
        <MetricDetail
          key={`${year}-${selected.key}`}
          year={year}
          metric={selected}
          onClose={() => setSelected(null)}
        />
      )}
      {memberMonth !== null && (
        <MemberBreakdown
          key={`${year}-${memberMonth}`}
          year={year}
          month={memberMonth}
          onClose={() => setMemberMonth(null)}
        />
      )}
    </DashboardShell>
  );
}
