import { api } from '@/lib/api';
import { env } from '@/lib/env';

export type OpportunityStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'INTEREST_OPEN'
  | 'INTEREST_CLOSED'
  | 'FUNDING_OPEN'
  | 'FULLY_SUBSCRIBED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'PAUSED'
  | 'CANCELLED'
  | 'DELETING';
export type ReturnSchedule = 'MONTHLY' | 'YEARLY' | 'AT_MATURITY';
export type OpportunityStructure = 'CO_OWNERSHIP' | 'CO_FUNDING' | 'FULL_OWNERSHIP';
export type ReturnModel =
  | 'PROFIT_SHARING_VARIABLE'
  | 'REVENUE_SHARING_VARIABLE'
  | 'PROJECTED_MONTHLY_RETURN'
  | 'CAPITAL_APPRECIATION'
  | 'HYBRID'
  | 'NO_PERIODIC_INCOME';
export type ProjectionType =
  | 'PERCENTAGE'
  | 'AMOUNT'
  | 'RANGE'
  | 'PERCENTAGE_RANGE'
  | 'AMOUNT_AND_PERCENTAGE_RANGE'
  | 'NOT_APPLICABLE';
export type TermType = 'FIXED_TERM' | 'LIFE_OF_ASSET';
export type DurationUnit = 'DAYS' | 'MONTHS' | 'YEARS';
export type AgreementStatus = 'DRAFT' | 'ACTIVE' | 'RETIRED';
export type InterestCurrency = 'NGN' | 'GBP' | 'USD';
export type PfreFee = {
  code: string;
  category: 'UPFRONT' | 'RECURRING';
  calculation: 'FIXED_PER_UNIT' | 'PERCENT_OF_CAPITAL' | 'PERCENT_OF_RECEIPT';
  value: number;
  payer: 'MEMBER' | 'PARTNER';
  beneficiary: 'PLAYTIVES' | 'PARTNER' | 'THIRD_PARTY';
  collection: 'ADDED' | 'INCLUDED' | 'DEDUCTED' | 'SEPARATE_INVOICE';
  priority: number;
  refundable: boolean;
  enabled: boolean;
  disclosure: string;
};
export type PfreTerms = {
  currency: 'NGN' | 'GBP' | 'USD';
  assetBudgetNaira: number;
  acquisitionCostsNaira: number;
  initialReserveNaira: number;
  otherApprovedFundingNaira: number;
  memberUnits: number;
  capitalPerUnitNaira: number;
  minimumUnits: number;
  maximumUnitsPerMember: number | null;
  fundingPolicy: 'FULL' | 'APPROVED_PARTIAL';
  partialFundingApprovalReference: string | null;
  incomeModel:
    'FIXED' | 'VARIABLE' | 'HYBRID' | 'LEASE' | 'DIVIDEND' | 'APPRECIATION' | 'COMPOUNDING';
  incomeAllocation: 'PRO_RATA' | 'MEMBER_AMOUNT';
  projectedGrossIncomeNaira: number;
  projectedMemberIncomeNaira: number | null;
  periodMonths: number;
  fees: PfreFee[];
  holders: Array<{
    name: string;
    kind: 'MEMBER' | 'PLAYTIVES_SWEAT' | 'PLAYTIVES_CASH' | 'PARTNER' | 'OTHER';
    units: number;
  }>;
  projectedExpensesNaira: number;
  projectedPeriodicReserveNaira: number;
  principalPolicy: 'AT_MATURITY' | 'PERIODIC' | 'ON_EXIT';
  rolloverPolicy: 'NONE' | 'MEMBER_ELECTION' | 'COMPOUND';
};
export type PfreVersion = {
  _id: string;
  version: number;
  revision: number;
  status: 'DRAFT' | 'REVIEW' | 'APPROVED' | 'PUBLISHED' | 'SUPERSEDED' | 'ARCHIVED';
  terms: PfreTerms;
  agreementVersion: string;
  submittedBy: string | null;
  approvedBy: string | null;
};
export type PfrePreview = {
  currency: string;
  capitalTargetNaira: number;
  fundingNeedNaira: number;
  fundingAvailableNaira: number;
  shortfallNaira: number;
  totalEconomicUnits: number;
  ownershipPerMemberUnitPercent: number;
  companyOwnershipPercent: number;
  capitalPerUnitNaira: number;
  payablePerUnitNaira: number;
  totalMemberPayableNaira: number;
  upfrontFeesPerUnit: Array<{ code: string; amountNaira: number }>;
  projectedGrossIncomeNaira: number;
  projectedRecurringFees: Array<{ code: string; amountNaira: number }>;
  projectedExpensesNaira: number;
  projectedReserveNaira: number;
  projectedDistributableNaira: number;
  projectedMemberIncomeNaira: number;
  projectedCompanyEquityIncomeNaira: number;
  projectedCompanySpreadNaira: number;
  projectedCompanyRecurringIncomeNaira: number;
  projectedCompanyUpfrontFeesNaira: number;
  projectedReturnOnCapitalPercent: number;
  projectedReturnOnTotalPaidPercent: number;
  simpleAnnualReturnOnTotalPaidPercent: number;
  projectionOnly: true;
};
export type AssetLifecycleStatus =
  | 'FUNDING'
  | 'ACQUISITION_IN_PROGRESS'
  | 'ASSET_ACQUIRED'
  | 'COMPLIANCE_IN_PROGRESS'
  | 'OPERATOR_SETUP'
  | 'OPERATIONAL'
  | 'DISTRIBUTIONS_ACTIVE'
  | 'ASSET_SOLD';
export type OpportunityExecutionStage =
  | 'OFFER_CLOSED'
  | 'SOURCING_SELECTION'
  | 'PURCHASE_IN_PROGRESS'
  | 'AGREEMENT_DOCUMENTATION'
  | 'PREPARING_FOR_DEPLOYMENT'
  | 'DEAL_ACTIVE';
export type OpportunityExecutionProgress = {
  stage: string;
  label: string;
  note: string;
  expectedAt: string | null;
  updatedAt: string | null;
  commencementDate: string | null;
  isDerived: boolean;
  customStages?: boolean;
  steps: Array<{
    stage: string;
    label: string;
    date?: string | null;
    status: 'COMPLETED' | 'CURRENT' | 'UPCOMING';
  }>;
};

export interface Opportunity {
  _id: string;
  slug: string;
  title: string;
  category: string;
  opportunityStructure: OpportunityStructure;
  returnModel: ReturnModel;
  projectionType: ProjectionType;
  summary: string;
  transactionSummary?: string;
  riskSummary?: string;
  feeSummary?: string;
  actualDeploymentAt?: string | null;
  about?: string;
  agreement?: string;
  agreementVersion: string;
  agreementEffectiveDate: string | null;
  agreementStatus: AgreementStatus;
  agreementResourceUrl: string;
  pricePerUnitMinorUnits: number;
  minimumUnits: number;
  totalUnits: number;
  memberFundedUnits: number;
  sponsorUnits: number;
  totalEconomicUnits: number;
  fundingTargetMinorUnits: number;
  ownershipPerUnitPercent: number | null;
  maximumUnitsPerMember: number | null;
  availableUnits: number;
  relatedOpportunityId?: string | null;
  fullyFundedAt?: string | null;
  durationMonths: number | null;
  termType: TermType;
  durationValue: number | null;
  durationUnit: DurationUnit | null;
  fundingOpensAt: string | null;
  fundingDeadlineAt: string | null;
  closeWhenFullySubscribed: boolean;
  targetActivationAt: string | null;
  capitalExitDescription: string;
  projectionDisclaimer: string;
  projectedReturnRatePercent: number;
  profitDeductionPercent: number;
  projectedDistributionPerUnitMinorUnits: number | null;
  projectedDistributionPerUnitMinimumMinorUnits: number | null;
  projectedDistributionPerUnitMaximumMinorUnits: number | null;
  equivalentProjectedPercentage: number | null;
  equivalentProjectedMinimumPercentage: number | null;
  equivalentProjectedMaximumPercentage: number | null;
  projectedProfitMinorUnits: number;
  projectedMonthlyProfitMinorUnits: number | null;
  returnSchedule: ReturnSchedule;
  rolloverAllowed: boolean;
  rolloverCompoundsReturns: boolean;
  rolloverNextPrincipalMinorUnits: number | null;
  rolloverNextProjectedProfitMinorUnits: number | null;
  memberAvailabilityDate?: string | null;
  offerClosesAt?: string | null;
  commencementDate?: string | null;
  assetLifecycleEnabled: boolean;
  assetLifecycleStatus: AssetLifecycleStatus | null;
  fundingClosedAt: string | null;
  assetAcquiredAt: string | null;
  operationalAt: string | null;
  distributionStartAt: string | null;
  expectedActivationMinDays: number | null;
  expectedActivationMaxDays: number | null;
  currentMilestone: string;
  nextMilestone: string;
  location?: string;
  imageUrl?: string;
  imageKey?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageAlt?: string;
  interestModeEnabled: boolean;
  hideInterestFromDashboard: boolean;
  historicalOnly: boolean;
  accessMode?: 'PUBLIC' | 'SELECTED_MEMBERS_ONLY';
  invitedMemberIds?: string[];
  isConcluded?: boolean;
  activeOwnershipCount?: number;
  pendingOwnershipCount?: number;
  completedOwnershipCount?: number;
  unpaidCapitalCount?: number;
  interestCurrency: InterestCurrency;
  interestTargetAmount: number | null;
  interestOpensAt: string | null;
  interestClosesAt: string | null;
  showInterestProgress: boolean;
  collectOpeningCapital: boolean;
  collectRecurringAmount: boolean;
  recurringFrequency: 'monthly' | null;
  collectCapitalReadiness: boolean;
  interestAcknowledgementText: string;
  interestAcknowledgementVersion: string;
  interestQuestions: Array<{
    id: string;
    label: string;
    options: string[];
    required: boolean;
    answerType?: 'options' | 'options_with_text' | 'text';
    purpose?: 'participation_amount' | null;
    amountOptions?: Array<{ amount: number | null; minimum: boolean }>;
  }>;
  status: OpportunityStatus;
  publishedAt?: string | null;
  revision: number;
  executionStage: OpportunityExecutionStage | null;
  executionStageNote: string;
  executionStageExpectedAt: string | null;
  executionStageUpdatedAt: string | null;
  executionCustomSteps: Array<{
    _id: string;
    label: string;
    note: string;
    stageDate: string;
    createdAt: string;
  }>;
  executionProgress: OpportunityExecutionProgress | null;
}

export type OpportunityExecutionStageHistory = {
  _id: string;
  previousStage: OpportunityExecutionStage | null;
  newStage: OpportunityExecutionStage | null;
  customLabel?: string;
  stageDate?: string | null;
  publicNote: string;
  expectedAt: string | null;
  regressionReason: string;
  notificationChannels: string[];
  changedBy: { name: string; email: string };
  createdAt: string;
};

export type OpportunityUpdate = {
  _id: string;
  title: string;
  body: string;
  milestone: string;
  visibility: 'PUBLIC' | 'COOWNERS_ONLY';
  attachments: string[];
  publishedAt: string;
  createdAt: string;
};

export type OpportunityInterestRegistration = {
  _id: string;
  openingCapital: number;
  participationAmount: number | null;
  participationAmountKind: 'exact' | 'minimum' | null;
  recurringAmount: number | null;
  recurringFrequency: 'monthly' | null;
  currency: InterestCurrency;
  capitalReadiness: 'available_now' | 'within_7_days' | 'not_sure' | null;
  status: string;
  acknowledgementVersion: string;
  answers: Array<{
    questionId: string;
    question: string;
    answer: string;
    customAmount?: number | null;
  }>;
  createdAt: string;
  updatedAt: string;
  userId: { _id: string; name: string; email: string; phone?: string | null };
  opportunityId: { _id: string; title: string; slug: string; interestCurrency?: InterestCurrency };
};

export type OpportunityPayload = Partial<
  Omit<
    Opportunity,
    | '_id'
    | 'slug'
    | 'availableUnits'
    | 'projectedProfitMinorUnits'
    | 'totalEconomicUnits'
    | 'fundingTargetMinorUnits'
    | 'ownershipPerUnitPercent'
    | 'equivalentProjectedPercentage'
    | 'equivalentProjectedMinimumPercentage'
    | 'equivalentProjectedMaximumPercentage'
    | 'projectedMonthlyProfitMinorUnits'
    | 'rolloverNextPrincipalMinorUnits'
    | 'rolloverNextProjectedProfitMinorUnits'
    | 'publishedAt'
  >
> &
  Pick<Opportunity, 'title' | 'category' | 'summary'>;

const requestKeys = new Map<string, string>();
function idempotencyKey(scope: string, payload: unknown): string {
  const fingerprint = `${scope}:${JSON.stringify(payload)}`;
  const existing = requestKeys.get(fingerprint);
  if (existing) return existing;
  const created = crypto.randomUUID();
  if (requestKeys.size >= 100) requestKeys.delete(requestKeys.keys().next().value ?? '');
  requestKeys.set(fingerprint, created);
  return created;
}

export const opportunityService = {
  pricingPreview: (terms: PfreTerms) =>
    api<PfrePreview>('/v1/admin/opportunities/pricing/preview', {
      method: 'POST',
      body: JSON.stringify({ terms }),
    }),
  pricingVersions: (id: string) => api<PfreVersion[]>(`/v1/admin/opportunities/${id}/pricing`),
  pricingSaveDraft: (id: string, terms: PfreTerms, revision?: number) =>
    api<{ version: PfreVersion; preview: PfrePreview }>(
      `/v1/admin/opportunities/${id}/pricing/draft`,
      { method: 'POST', body: JSON.stringify({ terms, revision }) },
    ),
  pricingSubmit: (id: string, version: number, revision: number) =>
    api<PfreVersion>(`/v1/admin/opportunities/${id}/pricing/${version}/submit`, {
      method: 'PATCH',
      body: JSON.stringify({ revision }),
    }),
  pricingApprove: (id: string, version: number, revision: number) =>
    api<PfreVersion>(`/v1/admin/opportunities/${id}/pricing/${version}/approve`, {
      method: 'PATCH',
      body: JSON.stringify({ revision }),
    }),
  pricingReturn: (id: string, version: number, revision: number) =>
    api<PfreVersion>(`/v1/admin/opportunities/${id}/pricing/${version}/return`, {
      method: 'PATCH',
      body: JSON.stringify({ revision }),
    }),
  list: () => api<Opportunity[]>('/v1/admin/opportunities'),
  get: (id: string) => api<Opportunity>(`/v1/admin/opportunities/${id}`),
  interests: (opportunityId?: string) =>
    api<OpportunityInterestRegistration[]>(
      `/v1/admin/opportunities/interests${opportunityId ? `?opportunityId=${encodeURIComponent(opportunityId)}` : ''}`,
    ),
  create: (payload: OpportunityPayload) =>
    api<Opportunity>('/v1/admin/opportunities', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey('create', payload) },
      body: JSON.stringify(payload),
    }),
  update: (id: string, revision: number, payload: Partial<OpportunityPayload>) =>
    api<Opportunity>(`/v1/admin/opportunities/${id}`, {
      method: 'PATCH',
      headers: {
        'Idempotency-Key': idempotencyKey(`update:${id}:${revision}`, payload),
        'If-Match': String(revision),
      },
      body: JSON.stringify(payload),
    }),
  executionStageHistory: (id: string) =>
    api<OpportunityExecutionStageHistory[]>(
      `/v1/admin/opportunities/${id}/execution-stage/history`,
    ),
  updates: (id: string) => api<OpportunityUpdate[]>(`/v1/admin/opportunities/${id}/updates`),
  publishUpdate: (
    id: string,
    payload: {
      title: string;
      body: string;
      milestone?: string;
      visibility: 'PUBLIC' | 'COOWNERS_ONLY';
      attachments?: string[];
    },
  ) =>
    api<OpportunityUpdate>(`/v1/admin/opportunities/${id}/updates`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateExecutionStage: (
    id: string,
    revision: number,
    payload: {
      stage: OpportunityExecutionStage;
      publicNote?: string;
      expectedAt?: string | null;
      notifyInApp?: boolean;
      notifyEmail?: boolean;
      regressionReason?: string;
    },
  ) =>
    api<Opportunity>(`/v1/admin/opportunities/${id}/execution-stage`, {
      method: 'PATCH',
      headers: {
        'Idempotency-Key': idempotencyKey(`execution-stage:${id}:${revision}`, payload),
        'If-Match': String(revision),
      },
      body: JSON.stringify(payload),
    }),
  appendExecutionStep: (
    id: string,
    revision: number,
    payload: {
      label: string;
      stageDate: string;
      publicNote?: string;
      notifyInApp?: boolean;
      notifyEmail?: boolean;
    },
  ) =>
    api<Opportunity>(`/v1/admin/opportunities/${id}/execution-stage`, {
      method: 'POST',
      headers: {
        'Idempotency-Key': idempotencyKey(`execution-step:${id}:${revision}`, payload),
        'If-Match': String(revision),
      },
      body: JSON.stringify(payload),
    }),
  updateExecutionStep: (
    id: string,
    stepId: string,
    revision: number,
    payload: { label: string; stageDate: string; publicNote?: string },
  ) =>
    api<Opportunity>(`/v1/admin/opportunities/${id}/execution-stage/${stepId}`, {
      method: 'PATCH',
      headers: {
        'Idempotency-Key': idempotencyKey(
          `execution-step-update:${id}:${stepId}:${revision}`,
          payload,
        ),
        'If-Match': String(revision),
      },
      body: JSON.stringify(payload),
    }),
  deleteExecutionStep: (id: string, stepId: string, revision: number) =>
    api<Opportunity>(`/v1/admin/opportunities/${id}/execution-stage/${stepId}`, {
      method: 'DELETE',
      headers: {
        'Idempotency-Key': idempotencyKey(`execution-step-delete:${id}:${stepId}:${revision}`, {
          stepId,
        }),
        'If-Match': String(revision),
      },
    }),
  delete: (id: string, revision: number, confirmationTitle: string) =>
    api<{ id: string; deleted: true }>(`/v1/admin/opportunities/${id}`, {
      method: 'DELETE',
      headers: {
        'Idempotency-Key': idempotencyKey(`delete:${id}:${revision}`, { confirmationTitle }),
        'If-Match': String(revision),
      },
      body: JSON.stringify({ confirmationTitle }),
    }),
  uploadImage: (file: File) => {
    const body = new FormData();
    body.append('image', file);
    return api<{ imageUrl: string; imageKey: string; imageWidth: number; imageHeight: number }>(
      '/v1/admin/opportunities/image',
      {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey('image', {
            name: file.name,
            size: file.size,
            type: file.type,
            lastModified: file.lastModified,
          }),
        },
        body,
      },
    );
  },
  subscribe: (onChange: () => void) => {
    const source = new EventSource(
      new URL('/v1/opportunities/events', env.NEXT_PUBLIC_API_URL).toString(),
    );
    source.addEventListener('opportunity', onChange);
    return () => source.close();
  },
};
