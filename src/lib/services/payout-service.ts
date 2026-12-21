import { api } from '@/lib/api';
import { type AdminDateRange, dateRangeSearchParams } from '@/lib/date-range';

export type MaturityPayoutStatus = 'PENDING' | 'PROCESSING' | 'APPROVED' | 'REJECTED';
export type UpcomingPayout = Readonly<{
  _id: string;
  userId: Readonly<{ _id: string; name: string; email: string }>;
  opportunityId: Readonly<{ _id: string; title: string }>;
  nextAccrualAt: string;
  maturityAt: string | null;
  units: number;
  investmentCapitalMinorUnits: number;
  projectedReturnRatePercent: number;
  estimatedReturnMinorUnits: number | null;
  nextCycle: number;
  scheduledReturnCycles: number;
  rolloverElection: 'PAYOUT' | 'COMPOUND' | null;
  rolloverCompoundsReturns: boolean;
}>;
export type UpcomingOpportunity = Readonly<{
  opportunityId: string;
  title: string;
  nextDueAt: string;
  lastDueAt: string;
  ownershipCount: number;
  memberCount: number;
  overdueCount: number;
  capitalMinorUnits: number;
  estimatedReturnMinorUnits: number;
  unestimatedCount: number;
}>;
export type MaturityPayout = Readonly<{
  _id: string;
  userId: Readonly<{ _id: string; name: string; email: string }>;
  opportunityId: Readonly<{ _id: string; title: string; slug: string }>;
  ownershipId: Readonly<{
    _id: string;
    units: number;
    amountMinorUnits: number;
    totalAccruedReturnMinorUnits: number;
  }>;
  principalMinorUnits: number;
  returnMinorUnits: number;
  totalPayoutMinorUnits: number;
  actualPayoutMinorUnits: number | null;
  status: MaturityPayoutStatus;
  processingDecision: 'APPROVED' | 'REJECTED' | null;
  reviewNote: string;
  preparedBy?: string | null;
  reviewedBy?: string | null;
  revision: number;
  createdAt: string;
  reviewedAt: string | null;
}>;

export type PayoutDetail = Readonly<{
  payout: MaturityPayout &
    Readonly<{
      userId: MaturityPayout['userId'] &
        Readonly<{ status: string; roles: string[]; createdAt: string }>;
      opportunityId: MaturityPayout['opportunityId'] &
        Readonly<{
          category: string;
          summary: string;
          durationMonths: number;
          projectedReturnRatePercent: number;
          projectedProfitMinorUnits: number;
          projectedMonthlyProfitMinorUnits: number | null;
          returnSchedule: string;
          rolloverAllowed: boolean;
          rolloverCompoundsReturns: boolean;
          location: string;
          memberAvailabilityDate: string | null;
          imageUrl: string;
        }>;
      ownershipId: MaturityPayout['ownershipId'] &
        Readonly<{
          investmentCapitalMinorUnits: number;
          cyclesAccrued: number;
          createdAt: string;
          completedAt: string | null;
          maturityAt: string | null;
        }>;
    }>;
  wallet: Readonly<{
    totalAvailableBalanceMinorUnits: number;
    deposit: Readonly<{ availableBalanceMinorUnits: number; pendingBalanceMinorUnits: number }>;
    earnings: Readonly<{ availableBalanceMinorUnits: number; lifetimeEarningsMinorUnits: number }>;
  }>;
  accruals: ReadonlyArray<
    Readonly<{
      _id: string;
      cycleNumber: number;
      principalBeforeMinorUnits: number;
      returnMinorUnits: number;
      principalAfterMinorUnits: number;
      rolledOver: boolean;
      status: string;
      scheduledFor: string;
    }>
  >;
}>;

export type PayoutPage = Readonly<{
  items: MaturityPayout[];
  pagination: Readonly<{ page: number; limit: number; totalItems: number; totalPages: number }>;
}>;
export type CapitalReturnOpportunity = Readonly<{
  opportunityId: string;
  title: string;
  payoutCount: number;
  memberCount: number;
  pendingCount: number;
  approvedCount: number;
  pendingMinorUnits: number;
  approvedMinorUnits: number;
  latestAt: string;
}>;
export type CapitalReturnOpportunityPage = Readonly<{
  items: CapitalReturnOpportunity[];
  pagination: Readonly<{ page: number; limit: number; totalItems: number; totalPages: number }>;
}>;

export type DuePayoutProcessingResult = Readonly<{
  eligibleOwnerships: number;
  preparedBatches: number;
  reconciledOwnerships: number;
  failedOwnerships: number;
}>;

export type CapitalReturnPreview = Readonly<{
  opportunity: Readonly<{ id: string; title: string }>;
  items: ReadonlyArray<
    Readonly<{
      payoutId: string;
      revision: number;
      status: MaturityPayoutStatus;
      user: Readonly<{ name: string; email: string }> | null;
      units: number;
      principalMinorUnits: number;
      calculatedMinorUnits: number;
      amountMinorUnits: number;
      eligible: boolean;
      reason: string | null;
    }>
  >;
}>;
export type CapitalReturnBulkResult = Readonly<{
  approvedCount: number;
  failedCount: number;
  approvedMinorUnits: number;
  results: ReadonlyArray<
    Readonly<{
      payoutId: string;
      status: 'APPROVED' | 'FAILED';
      amountMinorUnits: number;
      message?: string;
    }>
  >;
}>;

const keys = new Map<string, string>();
export const payoutService = {
  upcoming: (page = 1, opportunityId?: string) =>
    api<{
      items: UpcomingPayout[];
      pagination: { page: number; totalItems: number; totalPages: number };
    }>(
      `/v1/admin/payouts/upcoming?${new URLSearchParams({ page: String(page), limit: '20', ...(opportunityId ? { opportunityId } : {}) })}`,
      { cache: 'no-store' },
    ),
  upcomingOpportunities: (page = 1) =>
    api<{
      items: UpcomingOpportunity[];
      pagination: { page: number; totalItems: number; totalPages: number };
    }>(`/v1/admin/payouts/upcoming/opportunities?page=${page}&limit=12`, { cache: 'no-store' }),
  processDue: () =>
    api<DuePayoutProcessingResult>('/v1/admin/payouts/process-due', {
      method: 'POST',
    }),
  list: (
    status: MaturityPayoutStatus | undefined,
    range: AdminDateRange,
    page = 1,
    limit = 20,
    opportunityId?: string,
  ) =>
    api<PayoutPage>(
      `/v1/admin/payouts?${new URLSearchParams({ ...(status ? { status } : {}), page: String(page), limit: String(limit), ...(opportunityId ? { opportunityId } : {}), ...Object.fromEntries(new URLSearchParams(dateRangeSearchParams(range))) }).toString()}`,
      {
        cache: 'no-store',
      },
    ),
  opportunities: (status: MaturityPayoutStatus | undefined, range: AdminDateRange, page = 1) =>
    api<CapitalReturnOpportunityPage>(
      `/v1/admin/payouts/opportunities?${new URLSearchParams({ ...(status ? { status } : {}), page: String(page), limit: '12', ...Object.fromEntries(new URLSearchParams(dateRangeSearchParams(range))) }).toString()}`,
      { cache: 'no-store' },
    ),
  get: (id: string) => api<PayoutDetail>(`/v1/admin/payouts/${id}`, { cache: 'no-store' }),
  previewCapitalReturns: (opportunityId: string) =>
    api<CapitalReturnPreview>(`/v1/admin/payouts/opportunities/${opportunityId}/capital-returns`, {
      cache: 'no-store',
    }),
  approveCapitalReturns: (
    opportunityId: string,
    selections: ReadonlyArray<{ payoutId: string; revision: number }>,
  ) =>
    api<CapitalReturnBulkResult>(
      `/v1/admin/payouts/opportunities/${opportunityId}/capital-returns/approve`,
      {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ selections }),
      },
    ),
  setActualAmount: (payout: MaturityPayout, amountNaira: number) => {
    const fingerprint = `${payout._id}:${payout.revision}:amount:${amountNaira}`;
    const key = keys.get(fingerprint) ?? crypto.randomUUID();
    keys.set(fingerprint, key);
    return api<MaturityPayout>(`/v1/admin/payouts/${payout._id}/amount`, {
      method: 'PATCH',
      headers: { 'Idempotency-Key': key, 'If-Match': String(payout.revision) },
      body: JSON.stringify({ actualPayoutMinorUnits: Math.round(amountNaira * 100) }),
    });
  },
  review: (
    payout: MaturityPayout,
    status: 'APPROVED' | 'REJECTED',
    note = '',
    amountNaira?: number,
  ) => {
    const actualPayoutMinorUnits = amountNaira == null ? undefined : Math.round(amountNaira * 100);
    const fingerprint = `${payout._id}:${payout.revision}:${status}:${note}:${actualPayoutMinorUnits}`;
    const key = keys.get(fingerprint) ?? crypto.randomUUID();
    keys.set(fingerprint, key);
    return api<MaturityPayout>(`/v1/admin/payouts/${payout._id}`, {
      method: 'PATCH',
      headers: { 'Idempotency-Key': key, 'If-Match': String(payout.revision) },
      body: JSON.stringify({
        status,
        note,
        ...(actualPayoutMinorUnits == null ? {} : { actualPayoutMinorUnits }),
      }),
    });
  },
};
