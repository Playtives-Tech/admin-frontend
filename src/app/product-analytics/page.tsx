'use client';

import { useEffect, useState, type ReactNode } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BanknoteArrowDown,
  BanknoteArrowUp,
  BarChart3,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleGauge,
  Clock3,
  Coins,
  Eye,
  Layers3,
  MousePointerClick,
  PieChart,
  Repeat2,
  ShieldCheck,
  Target,
  TrendingUp,
  UsersRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/shell';
import { api } from '@/lib/api';

type Report = {
  days: number;
  timezone: string;
  cohort: string;
  funnel: {
    registered: number;
    minimumVerified: number;
    walletFunded: number;
    firstParticipation: number;
    activeCoOwners: number;
    repeatParticipation: number;
  };
  repeatParticipationRatePercent: number | null;
  biggestDropOff: { stage: string; count: number };
  acquisitionSources: Array<{
    source: string;
    registered: number;
    activated: number;
    repeated: number;
  }>;
  medianDaysToFirstParticipation: number | null;
  opportunityEvents: { views: number; starts: number; completions: number };
  opportunityJourney: {
    stages: Array<{ name: string; uniqueMemberOpportunityPairs: number }>;
    gaps: Array<{ from: string; to: string; withoutNextStep: number }>;
  };
  idleWalletMembers: number;
  wealthGoalMembers: number;
  goalActivation: {
    goalMembers: number;
    noGoalMembers: number;
    withGoal: number;
    withoutGoal: number;
    repeatWithGoal: number;
    repeatWithoutGoal: number;
  };
  collective: {
    members: number;
    contributorsThisPeriod: number;
    repeatContributorsThisPeriod: number;
    membersContributingMoreThanOnceInAMonth: number;
    membersWithPlans: number;
    membersWithGoals: number;
    planContributors: number;
    planRepeatContributors: number;
    flexibleContributors: number;
    flexibleRepeatContributors: number;
  };
  retention: Array<{
    days: number;
    eligibleMembers: number;
    retainedMembers: number;
    ratePercent: number | null;
  }>;
  settlementReinvestment: Array<{
    days: number;
    settledMembers: number;
    redeployedMembers: number;
    ratePercent: number | null;
  }>;
  engagement: {
    opportunityReviews: number;
    agreementViews: number;
    agreementAcceptances: number;
    participationConfirmations: number;
    participationFailures: number;
    fullyFundedViews: number;
    relatedOpportunityClicks: number;
    fullyFundedUniqueViewers: number;
    relatedClickersAfterView: number;
    relatedOpportunityParticipants: number;
    portfolioViewers: number;
    scoreViewers: number;
    collectiveViewers: number;
    goalSkips: number;
    walletFundingStarts: number;
    walletFundingSubmissions: number;
    walletFundingFailures: number;
    walletFundingCompletions: number;
    withdrawalStarts: number;
    withdrawalSubmissions: number;
    withdrawalFailures: number;
    withdrawalCompletions: number;
  };
  multipleProductTypeMembers: number;
  portfolio: {
    membersWithActivePositions: number;
    averageActivePositionsPerMember: number | null;
    membersWithTwoOrMoreActivePositions: number;
    membersWithMultipleSectors: number;
    pairedMembers: number;
    medianObservedChangeMinorUnits: number | null;
    trend: Array<{
      day: string;
      observedMembers: number;
      averageProductivePortfolioMinorUnits: number;
    }>;
  };
  opportunityPerformance: Array<{
    id: string;
    title: string;
    type: string;
    sector: string;
    views: number;
    uniqueViewers: number;
    starts: number;
    completedParticipants: number;
    conversionPercent: number | null;
    fundingPercent: number | null;
    status: string;
  }>;
  note: string;
};

type Section = 'overview' | 'acquisition' | 'journeys' | 'wealth' | 'opportunities';
const sections: Array<{ id: Section; label: string; icon: LucideIcon }> = [
  { id: 'overview', label: 'Overview', icon: PieChart },
  { id: 'acquisition', label: 'Acquisition', icon: UsersRound },
  { id: 'journeys', label: 'Journeys', icon: MousePointerClick },
  { id: 'wealth', label: 'Wealth & retention', icon: Coins },
  { id: 'opportunities', label: 'Opportunities', icon: BarChart3 },
];
const pageSize = 8;
const count = (value: number) => value.toLocaleString('en-NG');
const percent = (value: number | null) => (value == null ? '—' : `${value}%`);
const naira = (minorUnits: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(minorUnits / 100);

function SectionTitle({
  icon: Icon,
  title,
  detail,
  action,
}: {
  icon: LucideIcon;
  title: string;
  detail?: string;
  action?: ReactNode;
}): React.JSX.Element {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
          <Icon className="size-[18px]" strokeWidth={1.9} />
        </span>
        <div>
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          {detail && <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

function Metric({
  label,
  value,
  icon: Icon,
  detail,
  accent = false,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  detail?: string;
  accent?: boolean;
}): React.JSX.Element {
  return (
    <div
      className={`min-w-0 rounded-2xl border p-4 sm:p-5 ${accent ? 'border-brand/25 bg-brand/[0.045]' : 'bg-card'}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <Icon className="size-4 shrink-0 text-brand" strokeWidth={1.8} />
      </div>
      <p className="mt-3 break-words text-2xl font-semibold tabular-nums tracking-tight">
        {typeof value === 'number' ? count(value) : value}
      </p>
      {detail && <p className="mt-1 text-[11px] text-muted-foreground">{detail}</p>}
    </div>
  );
}

function DataPage({
  page,
  total,
  onChange,
}: {
  page: number;
  total: number;
  onChange: (page: number) => void;
}): React.JSX.Element | null {
  if (total <= pageSize) return null;
  const pages = Math.ceil(total / pageSize);
  return (
    <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-xs text-muted-foreground">
      <span>
        {count((page - 1) * pageSize + 1)}–{count(Math.min(page * pageSize, total))} of{' '}
        {count(total)}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="grid size-8 place-items-center rounded-lg border bg-card disabled:opacity-40"
        >
          <ChevronLeft className="size-4" />
        </button>
        <span className="min-w-12 text-center">
          {page} / {pages}
        </span>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= pages}
          aria-label="Next page"
          className="grid size-8 place-items-center rounded-lg border bg-card disabled:opacity-40"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

function TableShell({
  children,
  empty,
}: {
  children: ReactNode;
  empty?: boolean;
}): React.JSX.Element {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      {empty ? (
        <p className="p-6 text-sm text-muted-foreground">No records for this period.</p>
      ) : (
        children
      )}
    </div>
  );
}

function AnalyticsContent({
  report,
  section,
  sourcePage,
  setSourcePage,
  trendPage,
  setTrendPage,
  opportunityPage,
  setOpportunityPage,
}: {
  report: Report;
  section: Section;
  sourcePage: number;
  setSourcePage: (page: number) => void;
  trendPage: number;
  setTrendPage: (page: number) => void;
  opportunityPage: number;
  setOpportunityPage: (page: number) => void;
}): React.JSX.Element {
  const funnelSteps = [
    { label: 'Registered', value: report.funnel.registered, icon: UsersRound },
    { label: 'Verified', value: report.funnel.minimumVerified, icon: ShieldCheck },
    { label: 'Wallet funded', value: report.funnel.walletFunded, icon: Wallet },
    { label: 'Participated', value: report.funnel.firstParticipation, icon: CircleCheck },
    { label: 'Participated again', value: report.funnel.repeatParticipation, icon: Repeat2 },
  ];
  const sources = report.acquisitionSources.slice(
    (sourcePage - 1) * pageSize,
    sourcePage * pageSize,
  );
  const trend = report.portfolio.trend.slice((trendPage - 1) * pageSize, trendPage * pageSize);
  const opportunities = report.opportunityPerformance.slice(
    (opportunityPage - 1) * pageSize,
    opportunityPage * pageSize,
  );
  const largestGap = report.opportunityJourney.gaps.reduce<
    (typeof report.opportunityJourney.gaps)[number] | null
  >(
    (largest, gap) => (!largest || gap.withoutNextStep > largest.withoutNextStep ? gap : largest),
    null,
  );

  if (section === 'overview')
    return (
      <div className="space-y-6">
        <section>
          <SectionTitle
            icon={Activity}
            title="Activation funnel"
            detail="Members who registered in the selected period"
          />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {funnelSteps.map((step, index) => (
              <Metric
                key={step.label}
                label={step.label}
                value={step.value}
                icon={step.icon}
                detail={
                  index === 0
                    ? 'Registration cohort'
                    : report.funnel.registered
                      ? `${Math.round((step.value / report.funnel.registered) * 100)}% of registered`
                      : 'No cohort members'
                }
                accent={index === 3}
              />
            ))}
          </div>
        </section>
        <section>
          <SectionTitle icon={CircleGauge} title="Conversion signals" />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              label="Repeat rate"
              value={percent(report.repeatParticipationRatePercent)}
              icon={Repeat2}
            />
            <Metric
              label="Median to first participation"
              value={
                report.medianDaysToFirstParticipation == null
                  ? '—'
                  : `${report.medianDaysToFirstParticipation.toFixed(1)} days`
              }
              icon={Clock3}
            />
            <Metric label="Idle wallet members" value={report.idleWalletMembers} icon={Wallet} />
            <Metric label="Active co-owners" value={report.funnel.activeCoOwners} icon={Layers3} />
          </div>
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <SectionTitle icon={ArrowDownRight} title="Largest funnel drop-off" />
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs text-muted-foreground">{report.biggestDropOff.stage}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {count(report.biggestDropOff.count)}
              </p>
            </div>
            <p className="max-w-sm text-xs text-muted-foreground">
              Cohort milestones may occur in a different order.
            </p>
          </div>
        </section>
      </div>
    );

  if (section === 'acquisition')
    return (
      <div className="space-y-6">
        <section>
          <SectionTitle
            icon={UsersRound}
            title="Member acquisition"
            detail="First-touch source for the selected registration cohort"
          />
          <TableShell empty={!sources.length}>
            {sources.length > 0 && (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Source</th>
                        <th className="px-4 py-3 text-right font-medium">Registered</th>
                        <th className="px-4 py-3 text-right font-medium">Activated</th>
                        <th className="px-4 py-3 text-right font-medium">Repeated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sources.map((row) => (
                        <tr key={row.source} className="border-t">
                          <td className="px-4 py-3 font-medium">{row.source}</td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {count(row.registered)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {count(row.activated)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {count(row.repeated)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <DataPage
                  page={sourcePage}
                  total={report.acquisitionSources.length}
                  onChange={setSourcePage}
                />
              </>
            )}
          </TableShell>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Missing UTM source is shown as unattributed.
          </p>
        </section>
        <section>
          <SectionTitle icon={Target} title="Wealth Goal adoption" />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Goal members" value={report.wealthGoalMembers} icon={Target} />
            <Metric
              label="Activated with goal"
              value={`${count(report.goalActivation.withGoal)} / ${count(report.goalActivation.goalMembers)}`}
              icon={BadgeCheck}
            />
            <Metric
              label="Activated without goal"
              value={`${count(report.goalActivation.withoutGoal)} / ${count(report.goalActivation.noGoalMembers)}`}
              icon={UsersRound}
            />
            <Metric
              label="Repeat: goal / no goal"
              value={`${count(report.goalActivation.repeatWithGoal)} / ${count(report.goalActivation.repeatWithoutGoal)}`}
              icon={Repeat2}
            />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Association only; goals may have been created after activation.
          </p>
        </section>
        <section>
          <SectionTitle
            icon={CalendarDays}
            title="Wealth-building retention"
            detail="Members with a complete follow-up window"
          />
          <div className="grid gap-3 sm:grid-cols-3">
            {report.retention.map((item) => (
              <Metric
                key={item.days}
                label={`Within ${item.days} days`}
                value={percent(item.ratePercent)}
                icon={TrendingUp}
                detail={`${count(item.retainedMembers)} of ${count(item.eligibleMembers)} eligible`}
              />
            ))}
          </div>
        </section>
      </div>
    );

  if (section === 'journeys')
    return (
      <div className="space-y-6">
        <section>
          <SectionTitle
            icon={MousePointerClick}
            title="Opportunity journey"
            detail="Unique member and opportunity pairs at each step"
          />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {report.opportunityJourney.stages.map((stage, index) => (
              <Metric
                key={stage.name}
                label={stage.name}
                value={stage.uniqueMemberOpportunityPairs}
                icon={
                  index === 0
                    ? Eye
                    : index === report.opportunityJourney.stages.length - 1
                      ? CircleCheck
                      : ArrowRight
                }
              />
            ))}
          </div>
          {largestGap && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border bg-card px-4 py-3 text-xs">
              <ArrowDownRight className="size-4 text-brand" />
              <span className="text-muted-foreground">Largest observed gap</span>
              <strong>
                {largestGap.from} → {largestGap.to}
              </strong>
              <span className="ml-auto font-semibold tabular-nums">
                {count(largestGap.withoutNextStep)}
              </span>
            </div>
          )}
        </section>
        <section>
          <SectionTitle icon={Eye} title="Discovery & engagement" />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Opportunity views" value={report.opportunityEvents.views} icon={Eye} />
            <Metric
              label="Starts"
              value={report.opportunityEvents.starts}
              icon={MousePointerClick}
            />
            <Metric
              label="Completions"
              value={report.opportunityEvents.completions}
              icon={CircleCheck}
            />
            <Metric
              label="Participation failures"
              value={report.engagement.participationFailures}
              icon={Activity}
            />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Metric
              label="Portfolio viewers"
              value={report.engagement.portfolioViewers}
              icon={PieChart}
            />
            <Metric
              label="Score viewers"
              value={report.engagement.scoreViewers}
              icon={CircleGauge}
            />
            <Metric
              label="Collective viewers"
              value={report.engagement.collectiveViewers}
              icon={Layers3}
            />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Views and starts are events; feature viewers are unique members.
          </p>
        </section>
        <section>
          <SectionTitle
            icon={BanknoteArrowDown}
            title="Wallet journeys"
            detail="Events in the selected period"
          />
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="rounded-2xl border bg-card p-4">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                <BanknoteArrowDown className="size-4 text-brand" /> Funding
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <Metric
                  label="Started"
                  value={report.engagement.walletFundingStarts}
                  icon={ArrowUpRight}
                />
                <Metric
                  label="Submitted"
                  value={report.engagement.walletFundingSubmissions}
                  icon={ArrowRight}
                />
                <Metric
                  label="Credited"
                  value={report.engagement.walletFundingCompletions}
                  icon={CircleCheck}
                />
                <Metric
                  label="Client failures"
                  value={report.engagement.walletFundingFailures}
                  icon={Activity}
                />
              </div>
            </div>
            <div className="rounded-2xl border bg-card p-4">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                <BanknoteArrowUp className="size-4 text-brand" /> Withdrawals
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <Metric
                  label="Started"
                  value={report.engagement.withdrawalStarts}
                  icon={ArrowUpRight}
                />
                <Metric
                  label="Submitted"
                  value={report.engagement.withdrawalSubmissions}
                  icon={ArrowRight}
                />
                <Metric
                  label="Completed"
                  value={report.engagement.withdrawalCompletions}
                  icon={CircleCheck}
                />
                <Metric
                  label="Client failures"
                  value={report.engagement.withdrawalFailures}
                  icon={Activity}
                />
              </div>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            A request may complete in a later period.
          </p>
        </section>
        <section>
          <SectionTitle icon={ArrowRight} title="Fully funded discovery" />
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric
              label="Unique viewers"
              value={report.engagement.fullyFundedUniqueViewers}
              icon={Eye}
            />
            <Metric
              label="Clicked related"
              value={report.engagement.relatedClickersAfterView}
              icon={MousePointerClick}
            />
            <Metric
              label="Participated"
              value={report.engagement.relatedOpportunityParticipants}
              icon={CircleCheck}
            />
          </div>
        </section>
      </div>
    );

  if (section === 'wealth')
    return (
      <div className="space-y-6">
        <section>
          <SectionTitle icon={Layers3} title="Wealth Collective" />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Members" value={report.collective.members} icon={UsersRound} />
            <Metric
              label="Contributors"
              value={report.collective.contributorsThisPeriod}
              icon={Coins}
            />
            <Metric
              label="Repeat contributors"
              value={report.collective.repeatContributorsThisPeriod}
              icon={Repeat2}
            />
            <Metric
              label="Multiple in one month"
              value={report.collective.membersContributingMoreThanOnceInAMonth}
              icon={CalendarDays}
            />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              label="Members with plans"
              value={report.collective.membersWithPlans}
              icon={Target}
            />
            <Metric
              label="Members with goals"
              value={report.collective.membersWithGoals}
              icon={CircleGauge}
            />
            <Metric
              label="Plan repeat"
              value={`${count(report.collective.planRepeatContributors)} / ${count(report.collective.planContributors)}`}
              icon={Repeat2}
            />
            <Metric
              label="Flexible repeat"
              value={`${count(report.collective.flexibleRepeatContributors)} / ${count(report.collective.flexibleContributors)}`}
              icon={Repeat2}
            />
          </div>
        </section>
        <section>
          <SectionTitle icon={PieChart} title="Portfolio participation" />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              label="Active position holders"
              value={report.portfolio.membersWithActivePositions}
              icon={Layers3}
            />
            <Metric
              label="2+ positions"
              value={report.portfolio.membersWithTwoOrMoreActivePositions}
              icon={BarChart3}
            />
            <Metric
              label="Multiple sectors"
              value={report.portfolio.membersWithMultipleSectors}
              icon={PieChart}
            />
            <Metric
              label="Average positions"
              value={
                report.portfolio.averageActivePositionsPerMember == null
                  ? '—'
                  : report.portfolio.averageActivePositionsPerMember.toFixed(1)
              }
              icon={CircleGauge}
            />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Metric
              label="Multiple product types"
              value={report.multipleProductTypeMembers}
              icon={Repeat2}
            />
            <Metric
              label="Paired median change"
              value={
                report.portfolio.medianObservedChangeMinorUnits == null
                  ? '—'
                  : naira(report.portfolio.medianObservedChangeMinorUnits)
              }
              icon={ChartNoAxesCombined}
              detail={`${count(report.portfolio.pairedMembers)} members with 2+ observed days`}
            />
          </div>
        </section>
        <section>
          <SectionTitle
            icon={ChartNoAxesCombined}
            title="Observed portfolio trend"
            detail="Daily snapshots when members opened Portfolio"
          />
          <TableShell empty={!trend.length}>
            {trend.length > 0 && (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[470px] text-left text-xs">
                    <thead className="bg-muted/40 text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-medium">Lagos day</th>
                        <th className="px-4 py-3 text-right font-medium">Observed members</th>
                        <th className="px-4 py-3 text-right font-medium">Average portfolio</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trend.map((row) => (
                        <tr key={row.day} className="border-t">
                          <td className="px-4 py-3">{row.day}</td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {count(row.observedMembers)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {naira(row.averageProductivePortfolioMinorUnits)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <DataPage
                  page={trendPage}
                  total={report.portfolio.trend.length}
                  onChange={setTrendPage}
                />
              </>
            )}
          </TableShell>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Daily averages reflect only observed members; paired change compares the same members.
          </p>
        </section>
        <section>
          <SectionTitle
            icon={Repeat2}
            title="Settlement to reinvestment"
            detail="Eligible members with a complete follow-up window"
          />
          <div className="grid gap-3 sm:grid-cols-3">
            {report.settlementReinvestment.map((item) => (
              <Metric
                key={item.days}
                label={`Within ${item.days} days`}
                value={percent(item.ratePercent)}
                icon={Repeat2}
                detail={`${count(item.redeployedMembers)} of ${count(item.settledMembers)} settled`}
              />
            ))}
          </div>
        </section>
      </div>
    );

  return (
    <section>
      <SectionTitle
        icon={BarChart3}
        title="Opportunity performance"
        detail="Observed activity and funding by opportunity"
      />
      <TableShell empty={!opportunities.length}>
        {opportunities.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[890px] text-left text-xs">
                <thead className="bg-muted/40 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Opportunity</th>
                    <th className="px-3 py-3 font-medium">Type · sector</th>
                    <th className="px-3 py-3 text-right font-medium">Views</th>
                    <th className="px-3 py-3 text-right font-medium">Unique</th>
                    <th className="px-3 py-3 text-right font-medium">Starts</th>
                    <th className="px-3 py-3 text-right font-medium">Joined</th>
                    <th className="px-3 py-3 text-right font-medium">Conversion</th>
                    <th className="px-3 py-3 text-right font-medium">Funding</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {opportunities.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="max-w-56 px-4 py-3 font-medium">{item.title}</td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {item.type.replaceAll('_', ' ')}
                        <span className="block">{item.sector}</span>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{count(item.views)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {count(item.uniqueViewers)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{count(item.starts)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {count(item.completedParticipants)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {percent(item.conversionPercent)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {percent(item.fundingPercent)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-muted px-2 py-1 text-[11px]">
                          {item.status.replaceAll('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <DataPage
              page={opportunityPage}
              total={report.opportunityPerformance.length}
              onChange={setOpportunityPage}
            />
          </>
        )}
      </TableShell>
      <p className="mt-2 text-[11px] text-muted-foreground">
        Conversion is observed view to completion among unique viewers.
      </p>
    </section>
  );
}

export default function ProductAnalyticsPage(): React.JSX.Element {
  const [days, setDays] = useState(30);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [section, setSection] = useState<Section>('overview');
  const [sourcePage, setSourcePage] = useState(1);
  const [trendPage, setTrendPage] = useState(1);
  const [opportunityPage, setOpportunityPage] = useState(1);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (days === -1 && (!from || !to)) {
      setLoading(false);
      return;
    }
    let active = true;
    const query =
      days === -1
        ? `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
        : `days=${days}`;
    setLoading(true);
    void api<Report>(`/v1/admin/product-analytics?${query}`)
      .then((value) => {
        if (active) {
          setReport(value);
          setError('');
          setSourcePage(1);
          setTrendPage(1);
          setOpportunityPage(1);
        }
      })
      .catch(() => {
        if (active) {
          setReport(null);
          setError('Could not load product analytics.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days, from, to]);

  return (
    <DashboardShell title="Product analytics" description="Activation and conversion intelligence">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Performance snapshot</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Registration cohorts · Africa/Lagos
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="analytics-period" className="text-xs font-medium text-muted-foreground">
              Period
            </label>
            <select
              id="analytics-period"
              className="min-h-10 rounded-xl border bg-card px-3 text-xs"
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
            >
              <option value={1}>Today</option>
              <option value={7}>7 days</option>
              <option value={30}>30 days</option>
              <option value={90}>90 days</option>
              <option value={0}>All time</option>
              <option value={-1}>Custom</option>
            </select>
            {days === -1 && (
              <>
                <input
                  aria-label="From date"
                  type="date"
                  className="min-h-10 rounded-xl border bg-card px-3 text-xs"
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                />
                <input
                  aria-label="To date"
                  type="date"
                  className="min-h-10 rounded-xl border bg-card px-3 text-xs"
                  value={to}
                  onChange={(event) => setTo(event.target.value)}
                />
              </>
            )}
          </div>
        </div>
        <nav
          aria-label="Analytics sections"
          className="flex gap-1 overflow-x-auto rounded-2xl border bg-card p-1.5"
        >
          {sections.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                aria-current={section === item.id ? 'page' : undefined}
                className={`flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-xs font-medium transition-colors ${section === item.id ? 'bg-brand text-brand-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
              >
                <Icon className="size-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
        {error && (
          <div
            role="alert"
            className="border-destructive/30 bg-destructive/5 text-destructive rounded-xl border p-4 text-sm"
          >
            {error}
          </div>
        )}
        {days === -1 && (!from || !to) ? (
          <p className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
            Choose a start and end date.
          </p>
        ) : loading ? (
          <div
            role="status"
            className="rounded-xl border bg-card p-6 text-sm text-muted-foreground"
          >
            Loading analytics…
          </div>
        ) : report ? (
          <>
            <AnalyticsContent
              report={report}
              section={section}
              sourcePage={sourcePage}
              setSourcePage={setSourcePage}
              trendPage={trendPage}
              setTrendPage={setTrendPage}
              opportunityPage={opportunityPage}
              setOpportunityPage={setOpportunityPage}
            />
            <p className="border-t pt-4 text-[11px] text-muted-foreground">{report.note}</p>
          </>
        ) : null}
      </div>
    </DashboardShell>
  );
}
