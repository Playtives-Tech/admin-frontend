export type AnnualMetric = {
  key: string;
  label: string;
  section: 'cash' | 'ownership' | 'earnings' | 'collective' | 'internal' | 'pfre';
  groupableByMember: boolean;
  groupableByOpportunity: boolean;
  amountMinorUnits: number;
  count: number;
};

export type AnnualReport = {
  year: number;
  currency: 'NGN';
  timezone: string;
  from: string;
  toExclusive: string;
  generatedAt: string;
  status: 'DRAFT_NEEDS_RECONCILIATION';
  metrics: AnnualMetric[];
  members: {
    registeredThroughYearEnd: number;
    registeredInYear: number;
    byMonth: Array<{ month: string; count: number }>;
    definition: string;
  };
  headline: {
    externalWalletDepositsMinorUnits: number;
    adminCreditsMinorUnits: number;
    externallyPaidOwnershipsMinorUnits: number;
    completedWithdrawalsMinorUnits: number;
    walletOwnershipsMinorUnits: number;
    principalReturnedMinorUnits: number;
    earningsPaidMinorUnits: number;
  };
  issues: string[];
  definitions: string;
};

export type AnnualRow = {
  id: string;
  date: string;
  amountMinorUnits: number;
  memberId: string;
  memberName: string;
  memberEmail: string;
  opportunityId: string;
  opportunityTitle: string;
  reference: string;
};

export type AnnualRows = {
  source: string;
  label: string;
  items: AnnualRow[];
  total: number;
  amountMinorUnits: number;
  page: number;
  limit: number;
};

export const money = (minor: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
  }).format(minor / 100);
