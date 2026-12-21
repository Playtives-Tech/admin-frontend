import { api, downloadApiFile } from '@/lib/api';

export type WealthCollectiveCycle = Readonly<{
  _id: string;
  number: number;
  startsAt: string;
  endsAt: string;
  reconciliationOpensAt?: string | null;
  firstWindowOpensAt?: string | null;
  firstWindowClosesAt: string | null;
  secondWindowOpensAt: string | null;
  secondWindowClosesAt: string | null;
  secondWindowEnabled?: boolean;
  halfwayCandidateAt?: string | null;
  status: 'SCHEDULED' | 'OPEN' | 'CLOSED' | 'RECONCILED';
  actualReturnRateBps: number | null;
}>;

export type CollectiveTradeInput = Readonly<{
  reference: string;
  startsAt: string;
  endsAt: string;
  treatment: 'COMPOUND' | 'HOLD';
}> &
  Readonly<
    | { profitMinorUnits: number; profitRateBps?: never }
    | { profitRateBps: number; profitMinorUnits?: never }
  >;

export type CollectiveTradePreview = Readonly<{
  digest: string;
  totalProfitMinorUnits: number;
  allocations: ReadonlyArray<{
    contributionId: string;
    userId: string;
    investedBeforeMinorUnits: number;
    profitMinorUnits: number;
  }>;
}>;

export type CollectiveTrade = Readonly<{
  reference: string;
  startsAt: string;
  endsAt: string;
  profitMinorUnits: number;
  profitRateBps?: number;
  treatment: 'COMPOUND' | 'HOLD';
  _id: string;
  status: 'SETTLED';
  settledAt: string;
}>;

export type CollectiveReconciliationPreview = Readonly<{
  digest: string;
  cycleId: string;
  cycleNumber: number;
  actualReturnRateBps: number;
  canReconcile: boolean;
  blockers: string[];
  pendingDeploymentCount: number;
  pendingDeploymentMinorUnits: number;
  nextCycle: boolean;
  members: ReadonlyArray<{
    userId: string;
    name: string;
    email: string;
    capitalMinorUnits: number;
    awaitingDeploymentMinorUnits: number;
    eligibleDays: number;
    monthlyProfitMinorUnits: number;
    tradeProfitMinorUnits: number;
    compoundedProfitMinorUnits: number;
    heldProfitMinorUnits: number;
    rolloverMinorUnits: number;
    maturityPayoutMinorUnits: number;
    excluded: boolean;
  }>;
  totals: Readonly<{
    capitalMinorUnits: number;
    monthlyProfitMinorUnits: number;
    tradeProfitMinorUnits: number;
    rolloverMinorUnits: number;
    maturityPayoutMinorUnits: number;
    awaitingDeploymentMinorUnits: number;
  }>;
}>;

export type WealthCollectiveProgramme = Readonly<{
  _id: string;
  name: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  projectedTargetRateBps: number | null;
  settlementTimeframe: string;
  aboutFormat: 'TEXT' | 'MARKDOWN' | 'HTML';
  aboutContent: string;
  agreementFormat?: 'TEXT' | 'MARKDOWN' | 'HTML';
  agreementContent?: string;
  agreementVersion?: number;
}>;

export type WealthCollectivePeriod = 'today' | '7d' | '30d' | 'this-month' | 'last-month' | 'all';

export type WealthCollectiveBreakdown = Readonly<{
  totalMinorUnits: number;
  totalItems: number;
  sources: ReadonlyArray<{ _id: string; amountMinorUnits: number; count: number }>;
  items: ReadonlyArray<{
    _id: string;
    source: string;
    amountMinorUnits: number;
    occurredAt: string | null;
    reference: string;
    memberName: string;
    memberEmail: string;
  }>;
  page: number;
  totalPages: number;
}>;

export type WealthCollectiveOverview = Readonly<{
  programme: WealthCollectiveProgramme | null;
  cycles: WealthCollectiveCycle[];
  memberWalletBalanceMinorUnits: number;
  currentDeployedCapitalMinorUnits: number;
  currentDeployedMemberCount: number;
  futureRolloverMinorUnits: number;
  committedCapitalMinorUnits: number;
  reservedContributionMinorUnits: number;
  settledAmountMinorUnits: number;
  transactionCount: number;
  pendingEarlyExitCount: number;
  pendingEarlyExitCapitalMinorUnits: number;
  periodStats: Readonly<{
    label: string;
    comparisonLabel: string | null;
    fundsAddedMinorUnits: number;
    deployedMinorUnits: number;
    currentlyReservedMinorUnits: number;
    returnedUndeployedMinorUnits: number;
    paidOutMinorUnits: number;
    previousFundsAddedMinorUnits: number;
    previousDeployedMinorUnits: number;
    previousPaidOutMinorUnits: number;
  }>;
  cycleStats: ReadonlyArray<{
    cycleId: string;
    committedCapitalMinorUnits: number;
    contributionCount: number;
    subscriberCount: number;
    scheduledAmountMinorUnits: number;
    scheduledCount: number;
    scheduledSubscriberCount: number;
    manualEligibleCount: number;
    manualEligibleMinorUnits: number;
    newCapitalMinorUnits: number;
    rolloverInMinorUnits: number;
    profitMinorUnits: number;
    rolloverOutMinorUnits: number;
    maturityPayoutMinorUnits: number;
    earlyExitPayoutMinorUnits: number;
    earlyExitPayoutCount: number;
  }>;
  updates: ReadonlyArray<{
    _id: string;
    title: string;
    body: string;
    format?: 'TEXT' | 'MARKDOWN';
    publishedAt: string;
  }>;
}>;
export type WealthCollectiveMember = Readonly<{
  userId: string;
  name: string;
  email: string;
  memberCode: string | null;
  amountMinorUnits: number;
  deployedMinorUnits: number;
  pendingRolloverMinorUnits: number;
  addedMinorUnits: number;
  profitMinorUnits: number;
  rolledForwardMinorUnits: number;
  projectedProfitMinorUnits: number | null;
  firstDeployedAt: string | null;
  contributionDetails: ReadonlyArray<{
    reference: string;
    amountMinorUnits: number;
    effectiveAt: string;
    deployedAt: string | null;
    rollover: boolean;
    projectedProfitMinorUnits: number | null;
  }>;
  contributionCount: number;
  scheduledAmountMinorUnits: number;
  scheduledCount: number;
  scheduledDeploymentAt: string | null;
  scheduledWindowLabel: '1st' | '16th' | null;
  agreementAccepted: boolean;
  agreementAcceptedAt: string | null;
  agreementSignatureName: string | null;
  monthlyContributionPlan: Readonly<{
    amountMinorUnits: number;
    method: 'MANUAL' | 'AUTOMATIC';
    preferredDebitDay: number | null;
    nextDebitAt: string | null;
    lastAttemptAt: string | null;
    lastStatus: 'PROCESSING' | 'SUCCESSFUL' | 'INSUFFICIENT_FUNDS' | 'FAILED' | null;
    reminderDay: number | null;
    nextReminderAt: string | null;
  }> | null;
}>;

export type WealthCollectiveMemberPage = Readonly<{
  cycleId: string;
  projectionRateBps: number | null;
  projectionUnavailableReason: string | null;
  members: WealthCollectiveMember[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}>;

export type WealthCollectiveExitPage = Readonly<{
  requests: ReadonlyArray<{
    _id: string;
    userId: { _id: string; name: string; email: string; memberCode?: string };
    capitalMinorUnits: number;
    forfeitedProfitMinorUnits: number;
    settlementTimeframe: string;
    eligibleSettlementAt: string | null;
    canSettle: boolean;
    status: 'REQUESTED' | 'COMPLETED';
    requestedAt: string;
    completedAt: string | null;
  }>;
  pagination: { page: number; limit: number; total: number; totalPages: number };
}>;

export const wealthCollectiveService = {
  exportOverviewBreakdown: (metric: string, period: WealthCollectivePeriod) =>
    downloadApiFile(
      `/v1/admin/collectives/overview/breakdown/export.csv?metric=${encodeURIComponent(metric)}&period=${period}`,
      `wealth-collective-${metric}.csv`,
    ),
  overviewBreakdown: (metric: string, period: WealthCollectivePeriod, page = 1) =>
    api<WealthCollectiveBreakdown>(
      `/v1/admin/collectives/overview/breakdown?metric=${encodeURIComponent(metric)}&period=${period}&page=${page}`,
      { cache: 'no-store' },
    ),
  overview: (period: WealthCollectivePeriod = '30d') =>
    api<WealthCollectiveOverview>(`/v1/admin/collectives/overview?period=${period}`, {
      cache: 'no-store',
    }),
  cycleMembers: (cycleId: string, page = 1, limit = 20) =>
    api<WealthCollectiveMemberPage>(
      `/v1/admin/collectives/cycles/${cycleId}/members?page=${page}&limit=${limit}`,
      { cache: 'no-store' },
    ),
  exportCycleMembers: (cycleId: string, cycleNumber: number) =>
    downloadApiFile(
      `/v1/admin/collectives/cycles/${cycleId}/members/export.csv`,
      `wealth-collective-month-${cycleNumber}-members.csv`,
    ),
  publishUpdate: (input: { title: string; body: string; format: 'TEXT' | 'MARKDOWN' }) =>
    api('/v1/admin/collectives/updates', { method: 'POST', body: JSON.stringify(input) }),
  updatePublishedUpdate: (
    updateId: string,
    input: { title: string; body: string; format: 'TEXT' | 'MARKDOWN' },
  ) =>
    api(`/v1/admin/collectives/updates/${updateId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  deletePublishedUpdate: (updateId: string) =>
    api(`/v1/admin/collectives/updates/${updateId}`, { method: 'DELETE' }),
  updateAbout: (input: { format: 'TEXT' | 'MARKDOWN' | 'HTML'; content: string }) =>
    api<WealthCollectiveProgramme>('/v1/admin/collectives/programme/about', {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  updateAgreement: (input: { format: 'TEXT' | 'MARKDOWN' | 'HTML'; content: string }) =>
    api<WealthCollectiveProgramme>('/v1/admin/collectives/programme/agreement', {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  updateProgrammeStart: (startsAt: string) =>
    api<WealthCollectiveProgramme>('/v1/admin/collectives/programme/start-date', {
      method: 'PATCH',
      body: JSON.stringify({ startsAt }),
    }),
  earlyExits: (page = 1, limit = 20) =>
    api<WealthCollectiveExitPage>(`/v1/admin/collectives/early-exits?page=${page}&limit=${limit}`, {
      cache: 'no-store',
    }),
  completeEarlyExit: (requestId: string) =>
    api(`/v1/admin/collectives/early-exits/${requestId}/complete`, { method: 'POST' }),
  createProgramme: (input: {
    name: string;
    startsAt: string;
    firstWindowClosesAt?: string;
    secondWindowClosesAt?: string;
    projectedTargetRateBps?: number;
    settlementTimeframe?: string;
  }) => api('/v1/admin/collectives/programme', { method: 'POST', body: JSON.stringify(input) }),
  reconciliationPreview: (cycleId: string, actualReturnRateBps: number) =>
    api<CollectiveReconciliationPreview>(
      `/v1/admin/collectives/cycles/${cycleId}/reconcile/preview`,
      {
        method: 'POST',
        body: JSON.stringify({ actualReturnRateBps }),
      },
    ),
  reconcileCycle: (cycleId: string, actualReturnRateBps: number, previewDigest?: string) =>
    api(`/v1/admin/collectives/cycles/${cycleId}/reconcile`, {
      method: 'POST',
      body: JSON.stringify({ actualReturnRateBps, ...(previewDigest ? { previewDigest } : {}) }),
    }),
  updateReconciliationTime: (cycleId: string, time: string | null) =>
    api<WealthCollectiveCycle>(`/v1/admin/collectives/cycles/${cycleId}/reconciliation-time`, {
      method: 'PATCH',
      body: JSON.stringify({ time }),
    }),
  listTrades: (cycleId: string) =>
    api<CollectiveTrade[]>(`/v1/admin/collectives/cycles/${cycleId}/trades`, { cache: 'no-store' }),
  previewTrade: (cycleId: string, input: CollectiveTradeInput) =>
    api<CollectiveTradePreview>(`/v1/admin/collectives/cycles/${cycleId}/trades/preview`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  settleTrade: (cycleId: string, input: CollectiveTradeInput, expectedDigest: string) =>
    api<CollectiveTrade>(`/v1/admin/collectives/cycles/${cycleId}/trades`, {
      method: 'POST',
      body: JSON.stringify({ ...input, expectedDigest, confirmed: true }),
    }),
  updateHalfwayWindow: (cycleId: string, enabled: boolean) =>
    api(`/v1/admin/collectives/cycles/${cycleId}/halfway-window`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    }),
  deployPending: (cycleId: string) =>
    api<{ count: number; amountMinorUnits: number }>(
      `/v1/admin/collectives/cycles/${cycleId}/deploy-pending`,
      { method: 'POST', body: JSON.stringify({ confirmed: true }) },
    ),
};
