'use client';

import { useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard/shell';
import { api } from '@/lib/api';

type Report = {
  days: number;
  timezone: string;
  cohort: string;
  funnel: { registered: number; minimumVerified: number; walletFunded: number; firstParticipation: number; activeCoOwners: number; repeatParticipation: number };
  repeatParticipationRatePercent: number | null;
  biggestDropOff: { stage: string; count: number };
  acquisitionSources: Array<{ source: string; registered: number; activated: number; repeated: number }>;
  medianDaysToFirstParticipation: number | null;
  opportunityEvents: { views: number; starts: number; completions: number };
  opportunityJourney: { stages: Array<{ name: string; uniqueMemberOpportunityPairs: number }>; gaps: Array<{ from: string; to: string; withoutNextStep: number }> };
  idleWalletMembers: number;
  wealthGoalMembers: number;
  goalActivation: { goalMembers: number; noGoalMembers: number; withGoal: number; withoutGoal: number; repeatWithGoal: number; repeatWithoutGoal: number };
  collective: { members: number; contributorsThisPeriod: number; repeatContributorsThisPeriod: number; membersContributingMoreThanOnceInAMonth: number; membersWithPlans: number; membersWithGoals: number; planContributors: number; planRepeatContributors: number; flexibleContributors: number; flexibleRepeatContributors: number };
  retention: Array<{ days: number; eligibleMembers: number; retainedMembers: number; ratePercent: number | null }>;
  settlementReinvestment: Array<{ days: number; settledMembers: number; redeployedMembers: number; ratePercent: number | null }>;
  engagement: { opportunityReviews: number; agreementViews: number; agreementAcceptances: number; participationConfirmations: number; participationFailures: number; fullyFundedViews: number; relatedOpportunityClicks: number; fullyFundedUniqueViewers: number; relatedClickersAfterView: number; relatedOpportunityParticipants: number; portfolioViewers: number; scoreViewers: number; collectiveViewers: number; goalSkips: number; walletFundingStarts: number; walletFundingSubmissions: number; walletFundingFailures: number; walletFundingCompletions: number; withdrawalStarts: number; withdrawalSubmissions: number; withdrawalFailures: number; withdrawalCompletions: number };
  multipleProductTypeMembers: number;
  portfolio: { membersWithActivePositions: number; averageActivePositionsPerMember: number | null; membersWithTwoOrMoreActivePositions: number; membersWithMultipleSectors: number; pairedMembers: number; medianObservedChangeMinorUnits: number | null; trend: Array<{ day: string; observedMembers: number; averageProductivePortfolioMinorUnits: number }> };
  opportunityPerformance: Array<{ id: string; title: string; type: string; sector: string; views: number; uniqueViewers: number; starts: number; completedParticipants: number; conversionPercent: number | null; fundingPercent: number | null; status: string }>;
  note: string;
};

const steps = [
  ['Registered', 'registered'], ['Minimum verification', 'minimumVerified'],
  ['Wallet funded', 'walletFunded'], ['First participation', 'firstParticipation'],
  ['Repeat participation', 'repeatParticipation'],
] as const;
const naira = (minorUnits: number) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(minorUnits / 100);

export default function ProductAnalyticsPage(): React.JSX.Element {
  const [days, setDays] = useState(30);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (days === -1 && (!from || !to)) return;
    let active = true;
    const query = days === -1 ? `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}` : `days=${days}`;
    void api<Report>(`/v1/admin/product-analytics?${query}`)
      .then(value => { if (active) { setReport(value); setError(''); } })
      .catch(() => { if (active) setError('Could not load product analytics.'); });
    return () => { active = false; };
  }, [days, from, to]);
  const largestOpportunityGap = report ? report.opportunityJourney.gaps.reduce((largest, gap) =>
    gap.withoutNextStep > largest.withoutNextStep ? gap : largest,
    report.opportunityJourney.gaps[0]) : null;
  return <DashboardShell title="Product analytics" description="Activation and conversion intelligence">
    <div className="space-y-6 p-4 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-2xl font-semibold">Product analytics</h1><p className="text-sm text-muted-foreground">Registration cohorts · Africa/Lagos reporting</p></div>
        <div className="flex flex-wrap items-center gap-2"><select aria-label="Reporting period" className="rounded-lg border bg-background p-2" value={days} onChange={event => setDays(Number(event.target.value))}>
          <option value={1}>Today</option><option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option><option value={0}>All time</option><option value={-1}>Custom</option>
        </select>{days === -1 ? <><input aria-label="From date" type="date" className="rounded-lg border bg-background p-2" value={from} onChange={event => setFrom(event.target.value)} /><input aria-label="To date" type="date" className="rounded-lg border bg-background p-2" value={to} onChange={event => setTo(event.target.value)} /></> : null}</div>
      </header>
      {error ? <p className="text-destructive">{error}</p> : null}
      {!report ? <p className="text-sm text-muted-foreground">Loading analytics…</p> : <>
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" aria-label="Activation funnel">
          {steps.map(([label, key], index) => {
            const value = report.funnel[key];
            return <div key={key} className="rounded-xl border bg-background p-4"><h2 className="text-xs font-medium text-muted-foreground">{label}</h2><p className="mt-2 text-2xl font-semibold">{value.toLocaleString()}</p><p className="mt-1 text-xs text-muted-foreground">{index === 0 ? 'Registration cohort' : report.funnel.registered ? `${Math.round(value / report.funnel.registered * 100)}% of registered members` : 'No registered members'}</p></div>;
          })}
        </section>
        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border p-4"><h2 className="text-sm font-semibold">Median time to activation</h2><p className="mt-2 text-xl">{report.medianDaysToFirstParticipation == null ? 'Not available' : `${report.medianDaysToFirstParticipation.toFixed(1)} days`}</p></div>
          <div className="rounded-xl border p-4"><h2 className="text-sm font-semibold">Idle wallet members in cohort</h2><p className="mt-2 text-xl">{report.idleWalletMembers.toLocaleString()}</p></div>
          <div className="rounded-xl border p-4"><h2 className="text-sm font-semibold">Opportunity journey events</h2><p className="mt-2 text-sm">Views {report.opportunityEvents.views} · Starts {report.opportunityEvents.starts} · Completions {report.opportunityEvents.completions}</p><p className="mt-1 text-xs text-muted-foreground">Event counts, not unique members</p></div>
        </section>
        <p className="text-sm text-muted-foreground">{report.funnel.activeCoOwners.toLocaleString()} members in this registration cohort currently hold an active opportunity position. {report.repeatParticipationRatePercent == null ? 'Repeat participation rate is not available.' : `${report.repeatParticipationRatePercent}% of activated members have participated in a second product or opportunity.`}</p>
        <p className="text-sm text-muted-foreground">Largest standard-path gap: {report.biggestDropOff.stage} · {report.biggestDropOff.count.toLocaleString()} members. Milestones can occur in a different order for some members.</p>
        <section className="overflow-x-auto rounded-xl border p-4"><h2 className="text-lg font-semibold">First-touch acquisition source</h2><table className="mt-2 min-w-[420px] text-left text-sm"><thead><tr><th className="pr-6">Source</th><th className="pr-6">Registered</th><th className="pr-6">Activated</th><th>Repeated</th></tr></thead><tbody>{report.acquisitionSources.map(row => <tr key={row.source}><td className="py-1 pr-6">{row.source}</td><td className="pr-6">{row.registered}</td><td className="pr-6">{row.activated}</td><td>{row.repeated}</td></tr>)}</tbody></table><p className="mt-2 text-xs text-muted-foreground">Captured from safe UTM fields on the sign-up link; existing members and links without UTM fields remain unattributed.</p></section>
        <section className="rounded-xl border p-4"><h2 className="text-sm font-semibold">Wealth Goal adoption</h2><p className="mt-2 text-xl">{report.wealthGoalMembers} of {report.funnel.registered} registered members in this cohort</p></section>
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border p-4"><h2 className="text-sm font-semibold">Collective contributors</h2><p className="mt-2 text-xl">{report.collective.contributorsThisPeriod}</p><p className="text-xs text-muted-foreground">{report.collective.membersContributingMoreThanOnceInAMonth} contributed more than once in at least one Lagos calendar month within the period</p></div>
          <div className="rounded-xl border p-4"><h2 className="text-sm font-semibold">Collective plans and goals</h2><p className="mt-2 text-sm">{report.collective.membersWithPlans} plans · {report.collective.membersWithGoals} goals</p></div>
          <div className="rounded-xl border p-4"><h2 className="text-sm font-semibold">Goal and activation</h2><p className="mt-2 text-sm">Goal set: {report.goalActivation.withGoal}/{report.goalActivation.goalMembers} activated · {report.goalActivation.repeatWithGoal} repeated</p><p className="text-sm">No goal: {report.goalActivation.withoutGoal}/{report.goalActivation.noGoalMembers} activated · {report.goalActivation.repeatWithoutGoal} repeated</p><p className="text-xs text-muted-foreground">Correlation only; goals may have been created after activation.</p></div>
          <div className="rounded-xl border p-4"><h2 className="text-sm font-semibold">Multiple product types</h2><p className="mt-2 text-xl">{report.multipleProductTypeMembers}</p></div>
        </section>
        <section className="rounded-xl border p-4"><h2 className="text-lg font-semibold">Portfolio participation</h2><p className="mt-2 text-sm">{report.portfolio.membersWithActivePositions} members hold active positions · {report.portfolio.membersWithTwoOrMoreActivePositions} hold 2+ positions · {report.portfolio.membersWithMultipleSectors} span multiple sectors.</p><p className="mt-1 text-sm">Average active positions per holder: {report.portfolio.averageActivePositionsPerMember ?? '—'}. {report.multipleProductTypeMembers} members have participated across multiple product types.</p><p className="mt-1 text-xs text-muted-foreground">Counts in the selected registration cohort, using operational position records.</p></section>
        <section className="rounded-xl border p-4"><h2 className="text-lg font-semibold">Observed Productive Portfolio growth</h2><p className="mt-2 text-sm">{report.portfolio.pairedMembers} members have Portfolio snapshots on at least two days. Median change between their first and latest observed day: {report.portfolio.medianObservedChangeMinorUnits == null ? 'Not yet available' : naira(report.portfolio.medianObservedChangeMinorUnits)}.</p>{report.portfolio.trend.length ? <div className="mt-3 overflow-x-auto"><table className="min-w-[400px] text-left text-sm"><thead><tr><th className="pr-6">Lagos day</th><th className="pr-6">Observed members</th><th>Average Productive Portfolio</th></tr></thead><tbody>{report.portfolio.trend.slice(-14).map(row => <tr key={row.day}><td className="py-1 pr-6">{row.day}</td><td className="pr-6">{row.observedMembers}</td><td>{naira(row.averageProductivePortfolioMinorUnits)}</td></tr>)}</tbody></table></div> : null}<p className="mt-2 text-xs text-muted-foreground">Snapshots use the member Portfolio calculation when the Portfolio is opened. Daily averages can vary with who viewed; paired change compares the same members. No earlier values are invented.</p></section>
        <section className="grid gap-3 lg:grid-cols-2">
          <div className="rounded-xl border p-4"><h2 className="text-lg font-semibold">Opportunity journey</h2><p className="mt-2 text-sm">{report.opportunityJourney.stages.map(stage => `${stage.name}: ${stage.uniqueMemberOpportunityPairs}`).join(' → ')}</p><p className="mt-2 text-sm">Largest observed gap: {largestOpportunityGap ? `${largestOpportunityGap.from} → ${largestOpportunityGap.to} (${largestOpportunityGap.withoutNextStep})` : '—'} · {report.engagement.participationFailures} recorded failures</p><p className="mt-2 text-sm">Fully funded: {report.engagement.fullyFundedUniqueViewers} unique viewers → {report.engagement.relatedClickersAfterView} clicked a related opportunity → {report.engagement.relatedOpportunityParticipants} participated there.</p><p className="mt-1 text-xs text-muted-foreground">Journey stages count unique member and opportunity pairs. A gap means no next step was observed within the selected period.</p></div>
          <div className="rounded-xl border p-4"><h2 className="text-lg font-semibold">Feature engagement</h2><p className="mt-2 text-sm">{report.engagement.portfolioViewers} Portfolio viewers · {report.engagement.scoreViewers} Wealth Builder Score viewers · {report.engagement.collectiveViewers} Collective viewers</p><p className="mt-1 text-xs text-muted-foreground">Unique members in the selected period. {report.engagement.goalSkips} members skipped a Wealth Goal.</p></div>
        </section>
        <section className="rounded-xl border p-4"><h2 className="text-lg font-semibold">Wallet journeys</h2><p className="mt-2 text-sm">Funding: {report.engagement.walletFundingStarts} starts · {report.engagement.walletFundingSubmissions} requests submitted · {report.engagement.walletFundingCompletions} confirmed credits · {report.engagement.walletFundingFailures} client failures</p><p className="mt-1 text-sm">Withdrawals: {report.engagement.withdrawalStarts} starts · {report.engagement.withdrawalSubmissions} requests submitted · {report.engagement.withdrawalCompletions} completed · {report.engagement.withdrawalFailures} client failures</p><p className="mt-1 text-xs text-muted-foreground">Event counts in the selected period. Confirmed credits and completed withdrawals come from server actions; requests may complete in a later period.</p></section>
        <section className="grid gap-3 lg:grid-cols-2">
          <div className="rounded-xl border p-4"><h2 className="text-lg font-semibold">Contribution Plan association</h2><p className="mt-2 text-sm">Current plan holders: {report.collective.planRepeatContributors}/{report.collective.planContributors} contributed more than once. Flexible contributors: {report.collective.flexibleRepeatContributors}/{report.collective.flexibleContributors}.</p><p className="mt-1 text-xs text-muted-foreground">Current plan status is used; this is association, not plan adherence or proof of impact.</p></div>
          <div className="rounded-xl border p-4"><h2 className="text-lg font-semibold">Wealth-building retention</h2>{report.retention.map(item => <p key={item.days} className="mt-2 text-sm">Within {item.days} days: {item.retainedMembers}/{item.eligibleMembers} eligible members ({item.ratePercent == null ? '—' : `${item.ratePercent}%`})</p>)}<p className="mt-1 text-xs text-muted-foreground">A further qualifying opportunity or funded Collective contribution after day one of registration.</p></div>
        </section>
        <section className="rounded-xl border p-4"><h2 className="text-lg font-semibold">Settlement to reinvestment</h2><div className="mt-2 grid gap-2 sm:grid-cols-3">{report.settlementReinvestment.map(item => <p key={item.days} className="text-sm">{item.days} days: {item.redeployedMembers}/{item.settledMembers} eligible members ({item.ratePercent == null ? '—' : `${item.ratePercent}%`})</p>)}</div><p className="mt-1 text-xs text-muted-foreground">Approved maturity payouts followed by a new opportunity ownership or funded Collective contribution. Only members with a complete follow-up window are included.</p></section>
        <section className="overflow-x-auto rounded-xl border"><h2 className="p-4 text-lg font-semibold">Opportunity performance</h2><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-muted/50 text-xs"><tr><th className="p-3">Opportunity</th><th className="p-3">Type</th><th className="p-3">Sector</th><th className="p-3">Views</th><th className="p-3">Unique viewers</th><th className="p-3">Starts</th><th className="p-3">Participants</th><th className="p-3">View → completion</th><th className="p-3">Funding</th><th className="p-3">Status</th></tr></thead><tbody>{report.opportunityPerformance.map(item => <tr key={item.id} className="border-t"><td className="p-3 font-medium">{item.title}</td><td className="p-3">{item.type.replaceAll('_', ' ')}</td><td className="p-3">{item.sector}</td><td className="p-3">{item.views}</td><td className="p-3">{item.uniqueViewers}</td><td className="p-3">{item.starts}</td><td className="p-3">{item.completedParticipants}</td><td className="p-3">{item.conversionPercent == null ? '—' : `${item.conversionPercent}%`}</td><td className="p-3">{item.fundingPercent == null ? '—' : `${item.fundingPercent}%`}</td><td className="p-3">{item.status}</td></tr>)}</tbody></table></section>
        <p className="text-xs text-muted-foreground">{report.note}</p>
      </>}
    </div>
  </DashboardShell>;
}
