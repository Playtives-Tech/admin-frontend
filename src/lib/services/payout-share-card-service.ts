import { api } from '@/lib/api';

export type GroupPayoutCard = Readonly<{
  opportunityTitle: string;
  paidAt: string;
  cycleStartedAt: string;
  cycleEndedAt: string;
  memberCount: number;
  units: number;
  profitPaidMinorUnits: number;
  capitalReturnedMinorUnits: number;
  capitalWorkingMinorUnits: number;
  totalPaidMinorUnits: number;
  minimumRatePercent: number | null;
  maximumRatePercent: number | null;
}>;

export function getGroupPayoutCard(batchId: string): Promise<GroupPayoutCard> {
  return api<GroupPayoutCard>(
    `/v1/admin/activity-logs/distribution/${encodeURIComponent(batchId)}/share-card`,
    { cache: 'no-store' },
  );
}
