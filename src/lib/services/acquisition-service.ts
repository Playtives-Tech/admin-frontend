import { api, downloadApiFile } from '@/lib/api';
import { type AdminDateRange, dateRangeSearchParams } from '@/lib/date-range';
import { defaultAdminDateRange } from '@/lib/date-range';

export type AcquisitionStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'REVERSING' | 'REVERSED';
export type AcquisitionSource = 'MEMBER_WALLET' | 'ADMIN_MANUAL';
export type AdminAcquisition = Readonly<{
  isFake?: boolean;
  _id: string;
  userId: Readonly<{ _id: string; name: string; email: string; status: string }>;
  opportunityId: Readonly<{
    _id: string;
    title: string;
    slug: string;
    category: string;
    status: string;
    availableUnits: number;
    totalUnits: number;
    returnSchedule?: 'MONTHLY' | 'YEARLY' | 'AT_MATURITY';
    projectedDistributionPerUnitMinimumMinorUnits?: number | null;
    projectedDistributionPerUnitMaximumMinorUnits?: number | null;
    equivalentProjectedMinimumPercentage?: number | null;
    equivalentProjectedMaximumPercentage?: number | null;
  }>;
  orderId: Readonly<{
    _id: string;
    amountMinorUnits: number;
    units: number;
    unitPriceMinorUnits: number;
  }>;
  units: number;
  amountMinorUnits: number;
  acquisitionSource?: AcquisitionSource;
  assignmentReference?: string | null;
  assignmentNote?: string;
  projectedReturnRatePercent: number;
  projectedReturnMinorUnits: number | null;
  returnSchedule?: 'MONTHLY' | 'YEARLY' | 'AT_MATURITY';
  projectedDistributionMinimumMinorUnits?: number | null;
  projectedDistributionMaximumMinorUnits?: number | null;
  equivalentProjectedMinimumPercentage?: number | null;
  equivalentProjectedMaximumPercentage?: number | null;
  ownershipPercentageAtPurchase: number | null;
  status: AcquisitionStatus;
  progressPercent: number;
  adminNote?: string;
  revision: number;
  createdAt: string;
  maturityAt: string | null;
  completedAt: string | null;
  reversedAt?: string | null;
  reversalReason?: string;
  reversalWalletAction?: 'CREDIT_WALLET' | 'DO_NOT_CREDIT' | null;
  refundedMinorUnits?: number;
  canReverse: boolean;
  canReclassify?: boolean;
  reclassificationBlockedReason?: string | null;
  reversalBlockedReason?: string | null;
}>;
export type AcquisitionStats = Readonly<{
  activeOwnerCount: number;
  totalAcquisitions: number;
  activeAcquisitions: number;
  totalUnits: number;
  totalAmountMinorUnits: number;
}>;
export type InternalCloseResult = Readonly<{
  candidates: number;
  reversed: number;
  skippedWalletDebits: number;
  skippedOther: number;
}>;

export const acquisitionService = {
  closeInternalAfterSettlement: (opportunityId: string) =>
    api<InternalCloseResult>(
      `/v1/admin/acquisitions/internal/close-after-settlement/${encodeURIComponent(opportunityId)}`,
      { method: 'POST' },
    ),
  reclassify: (ownershipId: string, input: { isInternal: boolean; reason: string }) =>
    api<AdminAcquisition>(
      `/v1/admin/acquisitions/${encodeURIComponent(ownershipId)}/classification`,
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      },
    ),
  list: (range: AdminDateRange = defaultAdminDateRange) =>
    api<AdminAcquisition[]>(`/v1/admin/acquisitions?${dateRangeSearchParams(range)}`, {
      cache: 'no-store',
    }),
  stats: (range: AdminDateRange = defaultAdminDateRange) =>
    api<AcquisitionStats>(`/v1/admin/acquisitions/stats?${dateRangeSearchParams(range)}`, {
      cache: 'no-store',
    }),
  exportCsv: (input: {
    range: AdminDateRange;
    search?: string;
    opportunityId?: string;
    status?: 'all' | AcquisitionStatus;
    classification?: 'all' | 'genuine' | 'internal';
  }) => {
    const query = new URLSearchParams(dateRangeSearchParams(input.range));
    if (input.search?.trim()) query.set('search', input.search.trim());
    if (input.opportunityId && input.opportunityId !== 'all')
      query.set('opportunityId', input.opportunityId);
    if (input.status && input.status !== 'all') query.set('status', input.status);
    if (input.classification && input.classification !== 'all')
      query.set('classification', input.classification);
    return downloadApiFile(
      `/v1/admin/acquisitions/export.csv?${query.toString()}`,
      'playtives-user-ownerships.csv',
    );
  },
  assignManual: (input: {
    isFake?: boolean;
    allowWithoutWalletBalance?: boolean;
    userId: string;
    opportunityId: string;
    units: number;
    amountMinorUnits: number;
    opportunityRevision: number;
    reference: string;
    note?: string;
    rolloverElection?: 'PAYOUT' | 'COMPOUND';
    remainingMonths?: number;
    returnRateOverridePercent?: number;
  }) =>
    api<AdminAcquisition>('/v1/admin/acquisitions/manual', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  reverse: (ownershipId: string, reason: string, walletAction: 'CREDIT_WALLET' | 'DO_NOT_CREDIT') =>
    api<AdminAcquisition>(`/v1/admin/acquisitions/${ownershipId}/reverse`, {
      method: 'POST',
      body: JSON.stringify({ reason, walletAction }),
    }),
};

export function projectedReturnForAcquisition(acquisition: AdminAcquisition): number {
  return (
    acquisition.projectedReturnMinorUnits ??
    Math.round((acquisition.amountMinorUnits * acquisition.projectedReturnRatePercent) / 100)
  );
}

const formatMoney = (value: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(value / 100);

function distributionBounds(acquisition: AdminAcquisition): Readonly<{
  minimum: number | null;
  maximum: number | null;
}> {
  const minimum =
    acquisition.projectedDistributionMinimumMinorUnits ??
    (acquisition.opportunityId.projectedDistributionPerUnitMinimumMinorUnits == null
      ? null
      : acquisition.opportunityId.projectedDistributionPerUnitMinimumMinorUnits *
        acquisition.units);
  const maximum =
    acquisition.projectedDistributionMaximumMinorUnits ??
    (acquisition.opportunityId.projectedDistributionPerUnitMaximumMinorUnits == null
      ? null
      : acquisition.opportunityId.projectedDistributionPerUnitMaximumMinorUnits *
        acquisition.units);
  return { minimum, maximum };
}

export function hasVariableProjectedDistribution(acquisition: AdminAcquisition): boolean {
  const { minimum, maximum } = distributionBounds(acquisition);
  return minimum !== null || maximum !== null;
}

export function projectedDistributionLabel(acquisition: AdminAcquisition): string {
  const { minimum, maximum } = distributionBounds(acquisition);
  if (minimum !== null && maximum !== null)
    return minimum === maximum
      ? formatMoney(minimum)
      : `${formatMoney(minimum)}–${formatMoney(maximum)}`;
  if (minimum !== null) return formatMoney(minimum);
  if (maximum !== null) return formatMoney(maximum);
  return formatMoney(projectedReturnForAcquisition(acquisition));
}

export function projectedDistributionSupportingText(acquisition: AdminAcquisition): string {
  if (!hasVariableProjectedDistribution(acquisition))
    return `${acquisition.projectedReturnRatePercent}% projected`;
  const schedule = acquisition.returnSchedule ?? acquisition.opportunityId.returnSchedule;
  return `${schedule === 'YEARLY' ? 'Yearly' : schedule === 'AT_MATURITY' ? 'At maturity' : 'Monthly'} projected distribution`;
}
