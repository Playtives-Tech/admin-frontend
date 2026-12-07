'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MdChevronRight, MdDeleteOutline, MdFileUpload } from 'react-icons/md';
import {
  CalendarDays,
  ArrowLeft,
  CircleHelp,
  ClipboardList,
  Eye,
  FileText,
  ImageIcon,
  Layers3,
  LockKeyhole,
  Repeat2,
  SlidersHorizontal,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/shell';
import { useAuth } from '@/components/providers/auth-provider';
import { notify } from '@/lib/notify';
import {
  Opportunity,
  OpportunityPayload,
  DurationUnit,
  opportunityService,
  OpportunityStructure,
  ProjectionType,
  ReturnModel,
  ReturnSchedule,
  TermType,
} from '@/lib/services/opportunity-service';
import { ExecutionProgressPanel } from './execution-progress-panel';
import { OpportunityUpdatesPanel } from './opportunity-updates-panel';
import { PfrePricingPanel } from './pfre-pricing-panel';
import type { PfreTerms } from '@/lib/services/opportunity-service';

type FormState = {
  title: string;
  category: string;
  relatedOpportunityId: string;
  summary: string;
  transactionSummary: string;
  riskSummary: string;
  feeSummary: string;
  about: string;
  agreement: string;
  agreementResourceUrl: string;
  price: string;
  minimumUnits: string;
  totalUnits: string;
  sponsorUnits: string;
  maximumUnitsPerMember: string;
  opportunityStructure: OpportunityStructure;
  returnModel: ReturnModel;
  projectionType: ProjectionType;
  projectedDistribution: string;
  projectedDistributionMinimum: string;
  projectedDistributionMaximum: string;
  termType: TermType;
  durationValue: string;
  durationUnit: DurationUnit;
  capitalExitDescription: string;
  projectionDisclaimer: string;
  returnRate: string;
  profitDeductionPercent: string;
  returnSchedule: ReturnSchedule;
  rolloverAllowed: boolean;
  rolloverCompoundsReturns: boolean;
  memberAvailabilityDate: string;
  offerClosesAt: string;
  commencementDate: string;
  actualDeploymentAt: string;
  assetLifecycleEnabled: boolean;
  assetLifecycleStatus:
    | 'FUNDING'
    | 'ACQUISITION_IN_PROGRESS'
    | 'ASSET_ACQUIRED'
    | 'COMPLIANCE_IN_PROGRESS'
    | 'OPERATOR_SETUP'
    | 'OPERATIONAL'
    | 'DISTRIBUTIONS_ACTIVE'
    | 'ASSET_SOLD';
  fundingClosedAt: string;
  assetAcquiredAt: string;
  operationalAt: string;
  distributionStartAt: string;
  expectedActivationMinDays: string;
  expectedActivationMaxDays: string;
  currentMilestone: string;
  nextMilestone: string;
  location: string;
  imageUrl: string;
  imageKey: string;
  imageWidth?: number;
  imageHeight?: number;
  imageAlt: string;
  interestModeEnabled: boolean;
  hideInterestFromDashboard: boolean;
  historicalOnly: boolean;
  accessMode: 'PUBLIC' | 'SELECTED_MEMBERS_ONLY';
  invitedMemberIds: string;
  interestCurrency: 'NGN' | 'GBP' | 'USD';
  interestTargetAmount: string;
  interestAcknowledgementText: string;
  interestQuestions: Array<{
    id: string;
    label: string;
    options: string[];
    required: boolean;
    answerType?: 'options' | 'options_with_text' | 'text';
    purpose?: 'participation_amount' | null;
    amountOptions?: Array<{ amount: number | null; minimum: boolean }>;
  }>;
};

const emptyForm: FormState = {
  title: '',
  category: '',
  relatedOpportunityId: '',
  summary: '',
  transactionSummary: '',
  riskSummary: '',
  feeSummary: '',
  about: '',
  agreement: '',
  agreementResourceUrl: '',
  price: '',
  minimumUnits: '1',
  totalUnits: '',
  sponsorUnits: '0',
  maximumUnitsPerMember: '',
  opportunityStructure: 'CO_OWNERSHIP',
  returnModel: 'PROJECTED_MONTHLY_RETURN',
  projectionType: 'PERCENTAGE',
  projectedDistribution: '',
  projectedDistributionMinimum: '',
  projectedDistributionMaximum: '',
  termType: 'FIXED_TERM',
  durationValue: '',
  durationUnit: 'MONTHS',
  capitalExitDescription: '',
  projectionDisclaimer:
    'Projected distribution figures are provided for planning only and are not guaranteed.',
  returnRate: '',
  profitDeductionPercent: '0',
  returnSchedule: 'MONTHLY',
  rolloverAllowed: false,
  rolloverCompoundsReturns: false,
  memberAvailabilityDate: '',
  offerClosesAt: '',
  commencementDate: '',
  actualDeploymentAt: '',
  assetLifecycleEnabled: false,
  assetLifecycleStatus: 'FUNDING',
  fundingClosedAt: '',
  assetAcquiredAt: '',
  operationalAt: '',
  distributionStartAt: '',
  expectedActivationMinDays: '',
  expectedActivationMaxDays: '',
  currentMilestone: '',
  nextMilestone: '',
  location: '',
  imageUrl: '',
  imageKey: '',
  imageAlt: '',
  interestModeEnabled: false,
  hideInterestFromDashboard: false,
  historicalOnly: false,
  accessMode: 'PUBLIC',
  invitedMemberIds: '',
  interestCurrency: 'NGN',
  interestTargetAmount: '',
  interestAcknowledgementText:
    'I understand this is an expression of interest only. No payment is required now, and submitting this does not mean that my position has been funded.',
  interestQuestions: [],
};

const inputClass =
  'min-h-10 rounded-xl border bg-background px-3 py-2 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15';
const editorSections: Array<{ id: string; label: string; icon: LucideIcon }> = [
  { id: 'pricing', label: 'Pricing', icon: Wallet },
  { id: 'access', label: 'Access', icon: LockKeyhole },
  { id: 'details', label: 'Details', icon: FileText },
  { id: 'terms', label: 'Terms & dates', icon: CalendarDays },
  { id: 'lifecycle', label: 'Lifecycle', icon: Layers3 },
  { id: 'interest', label: 'Interest', icon: ClipboardList },
  { id: 'rollover', label: 'Rollover', icon: Repeat2 },
  { id: 'media', label: 'Media', icon: ImageIcon },
];
const money = (minor: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(minor / 100);
const numberOrUndefined = (value: string) => (value === '' ? undefined : Number(value));
const draftStoragePrefix = 'playtives-admin:opportunity-editor-draft:';

type StoredDraft = { form: FormState; baseRevision?: number; pendingPricing?: PfreTerms | null };

function readDraft(key: string): StoredDraft | null {
  try {
    const stored = window.localStorage.getItem(key);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as StoredDraft;
    return parsed.form && typeof parsed.form === 'object'
      ? {
          form: { ...emptyForm, ...parsed.form },
          baseRevision: parsed.baseRevision,
          pendingPricing: parsed.pendingPricing ?? null,
        }
      : null;
  } catch {
    return null;
  }
}

function toForm(opportunity: Opportunity): FormState {
  return {
    title: opportunity.title,
    category: opportunity.category,
    relatedOpportunityId: opportunity.relatedOpportunityId ?? '',
    summary: opportunity.summary,
    transactionSummary: opportunity.transactionSummary ?? '',
    riskSummary: opportunity.riskSummary ?? '',
    feeSummary: opportunity.feeSummary ?? '',
    about: opportunity.about ?? '',
    agreement: opportunity.agreement ?? '',
    agreementResourceUrl: opportunity.agreementResourceUrl ?? '',
    price: String(opportunity.pricePerUnitMinorUnits / 100),
    minimumUnits: String(opportunity.minimumUnits),
    totalUnits: String(opportunity.totalUnits),
    sponsorUnits: String(opportunity.sponsorUnits ?? 0),
    maximumUnitsPerMember:
      opportunity.maximumUnitsPerMember == null ? '' : String(opportunity.maximumUnitsPerMember),
    opportunityStructure: opportunity.opportunityStructure ?? 'CO_OWNERSHIP',
    returnModel: opportunity.returnModel ?? 'PROJECTED_MONTHLY_RETURN',
    projectionType: opportunity.projectionType ?? 'PERCENTAGE',
    projectedDistribution:
      opportunity.projectedDistributionPerUnitMinorUnits == null
        ? ''
        : String(opportunity.projectedDistributionPerUnitMinorUnits / 100),
    projectedDistributionMinimum:
      opportunity.projectedDistributionPerUnitMinimumMinorUnits == null
        ? ''
        : String(opportunity.projectedDistributionPerUnitMinimumMinorUnits / 100),
    projectedDistributionMaximum:
      opportunity.projectedDistributionPerUnitMaximumMinorUnits == null
        ? ''
        : String(opportunity.projectedDistributionPerUnitMaximumMinorUnits / 100),
    termType: opportunity.termType ?? 'FIXED_TERM',
    durationValue:
      opportunity.durationValue == null
        ? opportunity.durationMonths == null
          ? ''
          : String(opportunity.durationMonths)
        : String(opportunity.durationValue),
    durationUnit: opportunity.durationUnit ?? 'MONTHS',
    capitalExitDescription: opportunity.capitalExitDescription ?? '',
    projectionDisclaimer:
      opportunity.projectionDisclaimer ??
      'Projected distribution figures are provided for planning only and are not guaranteed.',
    returnRate: String(opportunity.projectedReturnRatePercent),
    profitDeductionPercent: String(opportunity.profitDeductionPercent ?? 0),
    returnSchedule: opportunity.returnSchedule ?? 'MONTHLY',
    rolloverAllowed: opportunity.rolloverAllowed ?? false,
    rolloverCompoundsReturns: opportunity.rolloverCompoundsReturns ?? false,
    memberAvailabilityDate: opportunity.memberAvailabilityDate?.slice(0, 10) ?? '',
    offerClosesAt: opportunity.offerClosesAt?.slice(0, 10) ?? '',
    commencementDate: opportunity.commencementDate?.slice(0, 10) ?? '',
    actualDeploymentAt: opportunity.actualDeploymentAt?.slice(0, 10) ?? '',
    assetLifecycleEnabled: opportunity.assetLifecycleEnabled ?? false,
    assetLifecycleStatus: opportunity.assetLifecycleStatus ?? 'FUNDING',
    fundingClosedAt: opportunity.fundingClosedAt?.slice(0, 10) ?? '',
    assetAcquiredAt: opportunity.assetAcquiredAt?.slice(0, 10) ?? '',
    operationalAt: opportunity.operationalAt?.slice(0, 10) ?? '',
    distributionStartAt: opportunity.distributionStartAt?.slice(0, 10) ?? '',
    expectedActivationMinDays:
      opportunity.expectedActivationMinDays == null
        ? ''
        : String(opportunity.expectedActivationMinDays),
    expectedActivationMaxDays:
      opportunity.expectedActivationMaxDays == null
        ? ''
        : String(opportunity.expectedActivationMaxDays),
    currentMilestone: opportunity.currentMilestone ?? '',
    nextMilestone: opportunity.nextMilestone ?? '',
    location: opportunity.location ?? '',
    imageUrl: opportunity.imageUrl ?? '',
    imageKey: opportunity.imageKey ?? '',
    imageWidth: opportunity.imageWidth,
    imageHeight: opportunity.imageHeight,
    imageAlt: opportunity.imageAlt ?? '',
    interestModeEnabled: opportunity.interestModeEnabled ?? false,
    hideInterestFromDashboard: opportunity.hideInterestFromDashboard ?? false,
    historicalOnly: opportunity.historicalOnly ?? false,
    accessMode: opportunity.accessMode ?? 'PUBLIC',
    invitedMemberIds: (opportunity.invitedMemberIds ?? []).join(', '),
    interestCurrency: opportunity.interestCurrency ?? 'NGN',
    interestTargetAmount:
      opportunity.interestTargetAmount == null ? '' : String(opportunity.interestTargetAmount),
    interestAcknowledgementText:
      opportunity.interestAcknowledgementText ?? emptyForm.interestAcknowledgementText,
    interestQuestions: opportunity.interestQuestions ?? [],
  };
}

export function OpportunityEditor({
  opportunityId,
  copyFromId,
  historicalMode = false,
}: {
  opportunityId?: string;
  copyFromId?: string;
  historicalMode?: boolean;
}): React.JSX.Element {
  const { user } = useAuth();
  const isSuperAdmin = user?.roles.includes('SUPER_ADMIN') ?? false;
  const router = useRouter();
  const [form, setForm] = useState<FormState>({ ...emptyForm, historicalOnly: historicalMode });
  const [relatedCandidates, setRelatedCandidates] = useState<Opportunity[]>([]);
  useEffect(() => {
    void opportunityService
      .list()
      .then(setRelatedCandidates)
      .catch(() => undefined);
  }, []);
  const [loading, setLoading] = useState(Boolean(opportunityId || copyFromId));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [revision, setRevision] = useState(1);
  const [loadedOpportunity, setLoadedOpportunity] = useState<Opportunity | null>(null);
  const [pendingPricing, setPendingPricing] = useState<PfreTerms | null>(null);
  const [currentStatus, setCurrentStatus] = useState<
    'DRAFT' | 'PUBLISHED' | 'INTEREST_OPEN' | 'INTEREST_CLOSED' | 'COMPLETED' | 'CANCELLED'
  >('DRAFT');
  const [draftReady, setDraftReady] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const suppressDraftPersistence = useRef(false);
  const previewDialogRef = useRef<HTMLDialogElement>(null);
  const draftKey = `${draftStoragePrefix}${opportunityId ?? (copyFromId ? `copy-${copyFromId}` : historicalMode ? 'historical-new' : 'new')}`;

  useEffect(() => {
    const draft = readDraft(draftKey);
    if (!opportunityId) {
      if (copyFromId) {
        opportunityService
          .get(copyFromId)
          .then((source) => {
            const copied = toForm(source);
            setForm(
              draft?.form ?? {
                ...copied,
                relatedOpportunityId: '',
                memberAvailabilityDate: '',
                offerClosesAt: '',
                commencementDate: '',
                distributionStartAt: '',
                fundingClosedAt: '',
                assetAcquiredAt: '',
                operationalAt: '',
                assetLifecycleStatus: 'FUNDING',
                currentMilestone: '',
                nextMilestone: '',
                imageUrl: '',
                imageKey: '',
                hideInterestFromDashboard: false,
              },
            );
            if (draft) notify.info('Restored your local opportunity draft.');
            if (draft?.pendingPricing) setPendingPricing(draft.pendingPricing);
          })
          .catch((error: unknown) =>
            notify.error(error instanceof Error ? error.message : 'Unable to copy opportunity'),
          )
          .finally(() => {
            setLoading(false);
            setDraftReady(true);
          });
        return;
      }
      if (draft) {
        setForm({ ...draft.form, historicalOnly: historicalMode });
        if (draft.pendingPricing) setPendingPricing(draft.pendingPricing);
        setIsDirty(true);
        notify.info('Restored your local opportunity draft.');
      }
      setDraftReady(true);
      return;
    }

    opportunityService
      .get(opportunityId)
      .then((value) => {
        setLoadedOpportunity(value);
        setRevision(value.revision);
        setCurrentStatus(
          ['PUBLISHED', 'INTEREST_OPEN', 'INTEREST_CLOSED', 'COMPLETED', 'CANCELLED'].includes(
            value.status,
          )
            ? (value.status as
                'PUBLISHED' | 'INTEREST_OPEN' | 'INTEREST_CLOSED' | 'COMPLETED' | 'CANCELLED')
            : 'DRAFT',
        );
        if (draft?.baseRevision === value.revision) {
          setForm({ ...draft.form, historicalOnly: value.historicalOnly ?? false });
          setIsDirty(true);
          notify.info('Restored your local opportunity draft.');
        } else {
          if (draft) window.localStorage.removeItem(draftKey);
          setForm(toForm(value));
        }
      })
      .catch((error: unknown) =>
        notify.error(error instanceof Error ? error.message : 'Unable to load opportunity'),
      )
      .finally(() => {
        setLoading(false);
        setDraftReady(true);
      });
  }, [draftKey, opportunityId, copyFromId, historicalMode]);

  useEffect(() => {
    if (!draftReady || !isDirty || suppressDraftPersistence.current) return;
    window.localStorage.setItem(
      draftKey,
      JSON.stringify({
        form,
        pendingPricing,
        baseRevision: opportunityId ? revision : undefined,
        savedAt: new Date().toISOString(),
      }),
    );
  }, [draftKey, draftReady, form, isDirty, opportunityId, pendingPricing, revision]);

  const projection = useMemo(() => {
    const principal = Math.round((Number(form.price) || 0) * 100);
    const profit = Math.round((principal * (Number(form.returnRate) || 0)) / 100);
    const duration = Number(form.durationValue) || 0;
    const monthly =
      form.returnSchedule === 'MONTHLY' && duration > 0 ? Math.round(profit / duration) : null;
    const nextPrincipal = form.rolloverAllowed ? principal + profit : null;
    return {
      profit,
      monthly,
      nextPrincipal,
      nextProfit:
        nextPrincipal == null
          ? null
          : Math.round((nextPrincipal * (Number(form.returnRate) || 0)) / 100),
    };
  }, [form.durationValue, form.price, form.returnRate, form.returnSchedule, form.rolloverAllowed]);

  const payload = (
    status: 'DRAFT' | 'PUBLISHED' | 'INTEREST_OPEN' | 'INTEREST_CLOSED' | 'COMPLETED' | 'CANCELLED',
  ): OpportunityPayload => ({
    title: form.title.trim(),
    category: form.category.trim(),
    relatedOpportunityId: form.relatedOpportunityId || null,
    summary: form.summary.trim(),
    transactionSummary: form.transactionSummary.trim(),
    riskSummary: form.riskSummary.trim(),
    feeSummary: form.feeSummary.trim(),
    about: form.about.trim(),
    agreement: form.agreement.trim(),
    agreementVersion: loadedOpportunity?.agreementVersion || '1.0',
    agreementStatus:
      status === 'PUBLISHED' ? 'ACTIVE' : loadedOpportunity?.agreementStatus || 'DRAFT',
    agreementEffectiveDate:
      status === 'PUBLISHED'
        ? loadedOpportunity?.agreementEffectiveDate || new Date().toISOString()
        : loadedOpportunity?.agreementEffectiveDate || undefined,
    agreementResourceUrl: form.agreementResourceUrl.trim() || undefined,
    pricePerUnitMinorUnits: Math.round((Number(form.price) || 0) * 100),
    minimumUnits: numberOrUndefined(form.minimumUnits),
    totalUnits: numberOrUndefined(form.totalUnits),
    memberFundedUnits: numberOrUndefined(form.totalUnits),
    sponsorUnits: numberOrUndefined(form.sponsorUnits),
    maximumUnitsPerMember: numberOrUndefined(form.maximumUnitsPerMember),
    opportunityStructure: form.opportunityStructure,
    returnModel: form.returnModel,
    projectionType: form.projectionType,
    projectedDistributionPerUnitMinorUnits:
      form.projectedDistribution === ''
        ? undefined
        : Math.round(Number(form.projectedDistribution) * 100),
    projectedDistributionPerUnitMinimumMinorUnits:
      form.projectedDistributionMinimum === ''
        ? undefined
        : Math.round(Number(form.projectedDistributionMinimum) * 100),
    projectedDistributionPerUnitMaximumMinorUnits:
      form.projectedDistributionMaximum === ''
        ? undefined
        : Math.round(Number(form.projectedDistributionMaximum) * 100),
    termType: form.termType,
    durationValue:
      form.termType === 'FIXED_TERM' ? numberOrUndefined(form.durationValue) : undefined,
    durationUnit: form.termType === 'FIXED_TERM' ? form.durationUnit : undefined,
    durationMonths:
      form.termType === 'FIXED_TERM' && form.durationUnit === 'MONTHS'
        ? numberOrUndefined(form.durationValue)
        : undefined,
    capitalExitDescription: form.capitalExitDescription.trim() || undefined,
    projectionDisclaimer: form.projectionDisclaimer.trim() || undefined,
    projectedReturnRatePercent: numberOrUndefined(form.returnRate),
    profitDeductionPercent: Number(form.profitDeductionPercent),
    returnSchedule: form.returnSchedule,
    rolloverAllowed: form.rolloverAllowed,
    rolloverCompoundsReturns: false,
    memberAvailabilityDate: form.memberAvailabilityDate || undefined,
    offerClosesAt: form.offerClosesAt || undefined,
    commencementDate: form.commencementDate || undefined,
    actualDeploymentAt: form.actualDeploymentAt || undefined,
    assetLifecycleEnabled: form.assetLifecycleEnabled,
    assetLifecycleStatus: form.assetLifecycleEnabled ? form.assetLifecycleStatus : undefined,
    fundingClosedAt: form.fundingClosedAt || undefined,
    assetAcquiredAt: form.assetAcquiredAt || undefined,
    operationalAt: form.operationalAt || undefined,
    distributionStartAt: form.distributionStartAt || undefined,
    expectedActivationMinDays: numberOrUndefined(form.expectedActivationMinDays),
    expectedActivationMaxDays: numberOrUndefined(form.expectedActivationMaxDays),
    currentMilestone: form.currentMilestone.trim() || undefined,
    nextMilestone: form.nextMilestone.trim() || undefined,
    location: form.location.trim(),
    imageUrl: form.imageUrl || undefined,
    imageKey: form.imageKey || undefined,
    imageWidth: form.imageWidth,
    imageHeight: form.imageHeight,
    imageAlt: form.imageAlt.trim(),
    interestModeEnabled: form.interestModeEnabled,
    hideInterestFromDashboard: form.hideInterestFromDashboard,
    historicalOnly: form.historicalOnly,
    accessMode: form.accessMode,
    invitedMemberIds:
      form.accessMode === 'SELECTED_MEMBERS_ONLY'
        ? form.invitedMemberIds
            .split(/[\s,]+/)
            .map((id) => id.trim())
            .filter(Boolean)
        : [],
    interestCurrency: form.interestCurrency,
    interestTargetAmount: numberOrUndefined(form.interestTargetAmount),
    showInterestProgress: form.interestModeEnabled,
    collectOpeningCapital: form.interestModeEnabled,
    collectRecurringAmount: form.interestModeEnabled,
    recurringFrequency: form.interestModeEnabled ? 'monthly' : null,
    collectCapitalReadiness: form.interestModeEnabled,
    interestAcknowledgementText: form.interestAcknowledgementText.trim(),
    interestAcknowledgementVersion: 'v1',
    interestQuestions: form.interestModeEnabled
      ? form.interestQuestions.map((question) => ({
          ...question,
          label: question.label.trim(),
          options: question.options.map((option) => option.trim()),
        }))
      : [],
    status,
  });

  async function save(
    status: 'DRAFT' | 'PUBLISHED' | 'INTEREST_OPEN' | 'INTEREST_CLOSED' | 'COMPLETED' | 'CANCELLED',
  ) {
    if (!opportunityId && pendingPricing && status !== 'DRAFT')
      return notify.error(
        'Save this opportunity as a draft before submitting or publishing pricing.',
      );
    if (!form.title.trim() || !form.category.trim() || !form.summary.trim())
      return notify.error('Title, category and summary are required.');
    if (
      !form.profitDeductionPercent.trim() ||
      !Number.isFinite(Number(form.profitDeductionPercent)) ||
      Number(form.profitDeductionPercent) < 0 ||
      Number(form.profitDeductionPercent) > 100
    )
      return notify.error('Enter a member profit deduction between 0% and 100%.');
    if (
      form.interestModeEnabled &&
      form.interestQuestions.some(
        (question) =>
          !question.label.trim() ||
          ((question.answerType ?? 'options') === 'text'
            ? question.options.length !== 0
            : question.options.some((option) => !option.trim()) ||
              question.options.length < 2 ||
              new Set(question.options.map((option) => option.trim().toLowerCase()).filter(Boolean))
                .size !== question.options.length),
      )
    )
      return notify.error(
        'Each question needs a title; option questions need at least two unique options.',
      );
    const amountQuestions = form.interestQuestions.filter(
      (question) => question.purpose === 'participation_amount',
    );
    if (
      form.interestModeEnabled &&
      (amountQuestions.length > 1 ||
        amountQuestions.some(
          (question) =>
            !question.required ||
            (question.answerType ?? 'options') !== 'options' ||
            question.amountOptions?.length !== question.options.length ||
            question.amountOptions.some(
              (option) =>
                option.amount !== null &&
                (!Number.isSafeInteger(option.amount) || option.amount <= 0),
            ) ||
            question.amountOptions.filter((option) => option.amount === null).length > 1,
        ))
    )
      return notify.error(
        'Configure one required amount question with a numeric value for each fixed option.',
      );
    if (status === 'PUBLISHED') {
      if (
        !form.memberAvailabilityDate ||
        !form.offerClosesAt ||
        (!form.assetLifecycleEnabled && !form.commencementDate)
      )
        return notify.error(
          'Offer open and offer close dates are required. Non-asset deals also require a deal start date.',
        );
      if (form.offerClosesAt <= form.memberAvailabilityDate)
        return notify.error('Offer close date must be after the offer open date.');
      if (form.commencementDate && form.commencementDate < form.offerClosesAt)
        return notify.error('Deal start date must be on or after the offer close date.');
    }
    setSaving(true);
    try {
      if (!opportunityId && pendingPricing) {
        await opportunityService.pricingPreview(pendingPricing);
        if (
          pendingPricing.capitalPerUnitNaira !== Number(form.price) ||
          pendingPricing.memberUnits !== Number(form.totalUnits)
        )
          throw new Error('Pricing capital and member units must match the opportunity form.');
      }
      if (opportunityId) await opportunityService.update(opportunityId, revision, payload(status));
      else {
        const created = await opportunityService.create(payload(status));
        if (pendingPricing) {
          try {
            await opportunityService.pricingSaveDraft(created._id, pendingPricing);
          } catch (error) {
            router.push(`/opportunities/${created._id}`);
            throw new Error(
              `Opportunity draft was created, but pricing was not saved: ${error instanceof Error ? error.message : 'unknown error'}. Open the draft to finish pricing.`,
            );
          }
        }
      }
      // Prevent a queued persistence effect from recreating the just-saved draft
      // before navigation completes (more visible on slower production networks).
      suppressDraftPersistence.current = true;
      window.localStorage.removeItem(draftKey);
      setIsDirty(false);
      notify.success(
        opportunityId
          ? 'Opportunity updated.'
          : status === 'PUBLISHED'
            ? 'Opportunity published.'
            : 'Draft saved.',
      );
      router.push('/opportunities');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Unable to save opportunity');
    } finally {
      setSaving(false);
    }
  }

  async function upload(file?: File) {
    if (!file) return;
    setUploading(true);
    try {
      const image = await opportunityService.uploadImage(file);
      setForm((current) => ({ ...current, ...image }));
      setIsDirty(true);
      notify.success('Image optimized and uploaded.');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Unable to upload image');
    } finally {
      setUploading(false);
    }
  }

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    suppressDraftPersistence.current = false;
    setIsDirty(true);
    setForm((current) => ({ ...current, [key]: value }));
  };

  const discardLocalDraft = (): void => {
    suppressDraftPersistence.current = true;
    window.localStorage.removeItem(draftKey);
    setIsDirty(false);
    window.location.reload();
  };
  if (loading)
    return (
      <DashboardShell title="Opportunity" description="Loading">
        <div className="p-12 text-center">Loading opportunity…</div>
      </DashboardShell>
    );

  return (
    <DashboardShell
      title={
        opportunityId
          ? 'Edit Opportunity'
          : form.historicalOnly
            ? 'New Historical Opportunity'
            : 'New Opportunity'
      }
      description="Create and manage opportunity details"
    >
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="rounded-2xl border bg-background/95 p-4 shadow-sm backdrop-blur xl:sticky xl:top-[68px] xl:z-20">
          <div>
            <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-xs">
              <Link
                href="/opportunities"
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-brand/25 bg-brand/5 px-2.5 py-1 font-semibold text-brand transition-colors hover:border-brand/40 hover:bg-brand/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <ArrowLeft aria-hidden="true" className="size-3.5" />
                Opportunities
              </Link>
              <MdChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
              <span aria-current="page" className="font-medium text-foreground">
                {opportunityId ? 'Edit' : 'New'}
              </span>
            </nav>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="max-w-[32rem] truncate text-base font-semibold tracking-tight">
                    {form.title || 'Untitled opportunity'}
                  </h1>
                  <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-brand">
                    {currentStatus.replaceAll('_', ' ')}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {isDirty ? 'Changes saved locally' : 'Draft recovery ready'} · * Required fields
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 [&_a]:min-h-9 [&_a]:text-xs [&_button]:min-h-9 [&_button]:text-xs">
                <button
                  type="button"
                  onClick={() => previewDialogRef.current?.showModal()}
                  className="flex items-center gap-2 rounded-xl border bg-card px-4 py-2 font-semibold text-brand transition hover:bg-brand/5"
                >
                  <Eye className="size-4" /> Preview
                </button>
                {isDirty ? (
                  <button
                    type="button"
                    onClick={discardLocalDraft}
                    className="rounded-xl border px-4 py-2 text-sm font-semibold text-muted-foreground"
                  >
                    Discard local changes
                  </button>
                ) : null}
                {opportunityId && isSuperAdmin && (
                  <Link
                    href={`/opportunities/${opportunityId}/delete`}
                    className="flex items-center gap-2 rounded-xl border border-red-500/30 px-4 py-2 text-sm font-semibold text-red-600"
                  >
                    <MdDeleteOutline /> Delete
                  </Link>
                )}
                {currentStatus !== 'DRAFT' ? (
                  <>
                    <button
                      disabled={saving || !isSuperAdmin}
                      onClick={() => save(currentStatus)}
                      className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {saving ? 'Saving opportunity…' : 'Save opportunity'}
                    </button>
                    {currentStatus === 'PUBLISHED' && isSuperAdmin ? (
                      <>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => {
                            if (
                              window.confirm(
                                'Mark this opportunity completed? This changes its published status and moves it to Closed. It does not pay members or return capital. All member positions must already be settled.',
                              )
                            )
                              void save('COMPLETED');
                          }}
                          className="rounded-xl border px-4 py-2 text-sm font-semibold disabled:opacity-60"
                          title="Close the opportunity after member positions are settled; this does not make a payout."
                        >
                          Mark completed
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => {
                            if (
                              window.confirm(
                                'Cancel this opportunity? Members will see it as cancelled.',
                              )
                            )
                              void save('CANCELLED');
                          }}
                          className="rounded-xl border border-red-500/40 px-4 py-2 text-sm font-semibold text-red-600 disabled:opacity-60"
                        >
                          Cancel
                        </button>
                      </>
                    ) : null}
                  </>
                ) : (
                  <>
                    <button
                      disabled={saving}
                      onClick={() => save('DRAFT')}
                      className="rounded-xl border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {saving ? 'Saving draft…' : 'Save draft'}
                    </button>
                    {!form.historicalOnly && (
                      <button
                        disabled={saving || !isSuperAdmin}
                        onClick={() => save('PUBLISHED')}
                        className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {saving ? 'Publishing…' : 'Publish opportunity'}
                      </button>
                    )}
                  </>
                )}
                {form.interestModeEnabled && !form.historicalOnly ? (
                  <button
                    disabled={saving || !isSuperAdmin}
                    onClick={() => save('INTEREST_OPEN')}
                    className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground"
                  >
                    Open interest
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
        <nav
          aria-label="Opportunity editor sections"
          className="flex gap-1 overflow-x-auto rounded-2xl border bg-card p-1.5"
        >
          {editorSections
            .filter(
              (item) =>
                item.id !== 'pricing' ||
                (!form.historicalOnly && !loadedOpportunity?.historicalOnly),
            )
            .map(({ id, label, icon: Icon }) => {
              return (
                <a
                  key={id}
                  href={`#${id}`}
                  className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-brand/5 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <Icon className="size-4" />
                  {label}
                </a>
              );
            })}
        </nav>
        {!isSuperAdmin ? (
          <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            Administrators can create and edit drafts. Only a super administrator can publish or
            change a live opportunity. You can still manage updates and execution stages below.
          </p>
        ) : null}
        <div className="grid gap-5">
          <div className="grid gap-4">
            {!form.historicalOnly && (!loadedOpportunity || !loadedOpportunity.historicalOnly) ? (
              <div id="pricing" className="scroll-mt-20 xl:scroll-mt-56">
                <PfrePricingPanel
                  opportunityId={opportunityId}
                  opportunityStatus={currentStatus}
                  seed={{
                    priceNaira: Number(form.price) || 0,
                    memberUnits: Number(form.totalUnits) || 0,
                    minimumUnits: Number(form.minimumUnits) || 1,
                    maximumUnitsPerMember: form.maximumUnitsPerMember
                      ? Number(form.maximumUnitsPerMember)
                      : null,
                  }}
                  pendingTerms={pendingPricing}
                  isSuperAdmin={isSuperAdmin}
                  onPendingChange={(terms) => {
                    setPendingPricing(terms);
                    setIsDirty(true);
                  }}
                />
              </div>
            ) : null}
            {/* Historical owner-only creation is paused; keep the form state and backend support.
            <section className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
              <label className="flex items-center gap-3 font-semibold">
                <input
                  type="checkbox"
                  checked={form.historicalOnly}
                  disabled={Boolean(opportunityId)}
                  onChange={(event) => set('historicalOnly', event.target.checked)}
                />
                Historical, owner-only opportunity (NGN)
              </label>
              <p className="mt-2">
                Use the full editor for its terms and agreement. This opportunity cannot be publicly
                published; members see it only after their ownership is imported.
              </p>
            </section>
            */}
            <section
              id="access"
              className="scroll-mt-20 rounded-2xl border bg-card p-5 shadow-sm xl:scroll-mt-56"
            >
              <div className="mb-4 flex items-start gap-3 border-b pb-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <LockKeyhole className="size-[18px]" />
                </span>
                <div>
                  <h2 className="text-base font-semibold">Member access</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Control who can view and join this opportunity.
                  </p>
                </div>
              </div>
              <label className="mt-3 block text-sm font-medium">
                Access mode
                <select
                  className={`${inputClass} mt-2 w-full`}
                  value={form.accessMode}
                  onChange={(event) =>
                    set('accessMode', event.target.value as FormState['accessMode'])
                  }
                >
                  <option value="PUBLIC">All members</option>
                  <option value="SELECTED_MEMBERS_ONLY">Selected members only</option>
                </select>
              </label>
              {form.accessMode === 'SELECTED_MEMBERS_ONLY' ? (
                <label className="mt-3 block text-sm font-medium">
                  Invited member IDs (comma-separated)
                  <textarea
                    className={`${inputClass} mt-2 w-full`}
                    value={form.invitedMemberIds}
                    onChange={(event) => set('invitedMemberIds', event.target.value)}
                    placeholder="Paste member IDs"
                  />
                </label>
              ) : null}
            </section>
            {loadedOpportunity && !form.assetLifecycleEnabled ? (
              <ExecutionProgressPanel
                opportunity={loadedOpportunity}
                onUpdated={(value) => {
                  setLoadedOpportunity(value);
                  setRevision(value.revision);
                }}
              />
            ) : null}
            <Section
              id="details"
              title="Opportunity details"
              description="What members see before they decide to participate."
            >
              <Field label="Opportunity title *" wide>
                <input
                  className={inputClass}
                  value={form.title}
                  onChange={(e) => set('title', e.target.value)}
                />
              </Field>
              <Field label="Sector / industry *">
                <input
                  className={inputClass}
                  value={form.category}
                  onChange={(e) => set('category', e.target.value)}
                  placeholder="e.g. Agriculture, Property, Logistics"
                />
              </Field>
              <Field label="Next opportunity (optional)" wide>
                <select
                  className={inputClass}
                  value={form.relatedOpportunityId}
                  onChange={(event) => set('relatedOpportunityId', event.target.value)}
                >
                  <option value="">None — show browse opportunities instead</option>
                  {relatedCandidates
                    .filter(
                      (candidate) =>
                        candidate._id !== opportunityId &&
                        candidate.status === 'PUBLISHED' &&
                        !candidate.interestModeEnabled,
                    )
                    .map((candidate) => (
                      <option key={candidate._id} value={candidate._id}>
                        {candidate.title}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Summary *" wide>
                <textarea
                  className={inputClass}
                  rows={3}
                  value={form.summary}
                  onChange={(e) => set('summary', e.target.value)}
                />
              </Field>
              <Field label="About" wide>
                <textarea
                  className={inputClass}
                  rows={6}
                  value={form.about}
                  onChange={(e) => set('about', e.target.value)}
                />
              </Field>
              <Field label="Underlying transaction" wide>
                <textarea
                  className={inputClass}
                  rows={4}
                  value={form.transactionSummary}
                  onChange={(e) => set('transactionSummary', e.target.value)}
                />
              </Field>
              <Field label="Material risks" wide>
                <textarea
                  className={inputClass}
                  rows={4}
                  value={form.riskSummary}
                  onChange={(e) => set('riskSummary', e.target.value)}
                />
              </Field>
              <Field label="Fees and deductions" wide>
                <textarea
                  className={inputClass}
                  rows={3}
                  value={form.feeSummary}
                  onChange={(e) => set('feeSummary', e.target.value)}
                />
              </Field>
              <Field label="Member agreement (Markdown supported)" wide>
                <textarea
                  className={inputClass}
                  rows={12}
                  value={form.agreement}
                  onChange={(e) => set('agreement', e.target.value)}
                  placeholder={
                    '# Member agreement\n\nUse headings, bullet lists, **bold text**, and normal paragraphs. Members see a short preview and can open the complete agreement.'
                  }
                />
              </Field>
              <Field label="Downloadable agreement resource (optional)">
                <input
                  type="url"
                  className={inputClass}
                  value={form.agreementResourceUrl}
                  onChange={(e) => set('agreementResourceUrl', e.target.value)}
                  placeholder="https://…/agreement.pdf"
                />
              </Field>
            </Section>
            <Section
              id="terms"
              title="Commercial terms"
              description="Use the agreed unit price and return terms."
            >
              <Field label="Price per unit (NGN)">
                <input
                  type="number"
                  min="0"
                  className={inputClass}
                  value={form.price}
                  onChange={(e) => set('price', e.target.value)}
                />
              </Field>
              <Field label="Minimum units">
                <input
                  type="number"
                  min="1"
                  className={inputClass}
                  value={form.minimumUnits}
                  onChange={(e) => set('minimumUnits', e.target.value)}
                />
              </Field>
              <Field label="Member-funded units">
                <input
                  type="number"
                  min="0"
                  className={inputClass}
                  value={form.totalUnits}
                  onChange={(e) => set('totalUnits', e.target.value)}
                />
              </Field>
              <Field label="Opportunity structure">
                <select
                  className={inputClass}
                  value={form.opportunityStructure}
                  onChange={(e) =>
                    set('opportunityStructure', e.target.value as OpportunityStructure)
                  }
                >
                  <option value="CO_OWNERSHIP">Co-ownership</option>
                  <option value="CO_FUNDING">Co-funding</option>
                  <option value="FULL_OWNERSHIP">Full ownership</option>
                </select>
              </Field>
              <Field label="Sponsor / sweat-equity units">
                <input
                  type="number"
                  min="0"
                  className={inputClass}
                  value={form.sponsorUnits}
                  onChange={(e) => set('sponsorUnits', e.target.value)}
                />
              </Field>
              <Field label="Maximum units per member">
                <input
                  type="number"
                  min="1"
                  className={inputClass}
                  value={form.maximumUnitsPerMember}
                  onChange={(e) => set('maximumUnitsPerMember', e.target.value)}
                />
              </Field>
              <Field label="Return model">
                <select
                  className={inputClass}
                  value={form.returnModel}
                  onChange={(e) => set('returnModel', e.target.value as ReturnModel)}
                >
                  <option value="PROFIT_SHARING_VARIABLE">Profit sharing — variable</option>
                  <option value="REVENUE_SHARING_VARIABLE">Revenue sharing — variable</option>
                  <option value="PROJECTED_MONTHLY_RETURN">Projected monthly return</option>
                  <option value="CAPITAL_APPRECIATION">Capital appreciation</option>
                  <option value="HYBRID">Hybrid</option>
                  <option value="NO_PERIODIC_INCOME">No periodic income</option>
                </select>
              </Field>
              <Field label="Projection type">
                <select
                  className={inputClass}
                  value={form.projectionType}
                  onChange={(e) => set('projectionType', e.target.value as ProjectionType)}
                >
                  <option value="PERCENTAGE">Percentage</option>
                  <option value="AMOUNT">Amount</option>
                  <option value="RANGE">Amount range</option>
                  <option value="PERCENTAGE_RANGE">Percentage range</option>
                  <option value="AMOUNT_AND_PERCENTAGE_RANGE">Amount + percentage range</option>
                  <option value="NOT_APPLICABLE">Not applicable</option>
                </select>
              </Field>
              {['AMOUNT', 'RANGE', 'AMOUNT_AND_PERCENTAGE_RANGE'].includes(form.projectionType) ? (
                <>
                  <Field label="Projected distribution per unit (NGN)">
                    <input
                      type="number"
                      min="0"
                      className={inputClass}
                      value={form.projectedDistribution}
                      onChange={(e) => set('projectedDistribution', e.target.value)}
                    />
                  </Field>
                  <Field label="Projected minimum per unit (NGN)">
                    <input
                      type="number"
                      min="0"
                      className={inputClass}
                      value={form.projectedDistributionMinimum}
                      onChange={(e) => set('projectedDistributionMinimum', e.target.value)}
                    />
                  </Field>
                  <Field label="Projected maximum per unit (NGN)">
                    <input
                      type="number"
                      min="0"
                      className={inputClass}
                      value={form.projectedDistributionMaximum}
                      onChange={(e) => set('projectedDistributionMaximum', e.target.value)}
                    />
                  </Field>
                </>
              ) : null}
              <Field label="Term type">
                <select
                  className={inputClass}
                  value={form.termType}
                  onChange={(e) => set('termType', e.target.value as TermType)}
                >
                  <option value="FIXED_TERM">Fixed term</option>
                  <option value="LIFE_OF_ASSET">Life of asset / open-ended</option>
                </select>
              </Field>
              {form.termType === 'FIXED_TERM' && (
                <>
                  <Field label="Duration (months)">
                    <input
                      type="number"
                      min="1"
                      className={inputClass}
                      value={form.durationValue}
                      onChange={(e) => set('durationValue', e.target.value)}
                    />
                  </Field>
                  <Field label="Duration unit">
                    <select
                      className={inputClass}
                      value={form.durationUnit}
                      onChange={(e) => set('durationUnit', e.target.value as DurationUnit)}
                    >
                      <option value="DAYS">Days</option>
                      <option value="MONTHS">Months</option>
                      <option value="YEARS">Years</option>
                    </select>
                  </Field>
                </>
              )}
              <Field
                label="Capital return terms"
                hint={
                  form.termType === 'LIFE_OF_ASSET'
                    ? 'Explain the qualifying event that returns members’ capital. This is shown to members.'
                    : 'Optional context shown alongside the fixed-term principal return date.'
                }
                wide
              >
                <textarea
                  className={`${inputClass} min-h-20 resize-y`}
                  value={form.capitalExitDescription}
                  onChange={(e) => set('capitalExitDescription', e.target.value)}
                  placeholder={
                    form.termType === 'LIFE_OF_ASSET'
                      ? 'Capital is returned upon sale of the truck or another qualifying exit event.'
                      : 'Capital is returned at the end of the fixed term.'
                  }
                />
              </Field>
              {['PERCENTAGE', 'PERCENTAGE_RANGE', 'AMOUNT_AND_PERCENTAGE_RANGE'].includes(
                form.projectionType,
              ) && (
                <Field label="Projected return (%)">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className={inputClass}
                    value={form.returnRate}
                    onChange={(e) => set('returnRate', e.target.value)}
                  />
                </Field>
              )}
              <Field
                label="Member profit deduction (%)"
                hint="Admin only. Applied to each member’s gross realised profit when a distribution is prepared. Existing approved payouts do not change."
              >
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  className={inputClass}
                  value={form.profitDeductionPercent}
                  onChange={(event) => set('profitDeductionPercent', event.target.value)}
                />
              </Field>
              <Field label="Return schedule">
                <select
                  className={inputClass}
                  value={form.returnSchedule}
                  onChange={(e) => set('returnSchedule', e.target.value as ReturnSchedule)}
                >
                  <option value="MONTHLY">Monthly</option>
                  <option value="YEARLY">Yearly</option>
                  <option value="AT_MATURITY">At maturity</option>
                </select>
              </Field>
              <Field
                label="Projection disclaimer"
                hint="Explain that projected distributions are estimates, not guaranteed returns."
                wide
              >
                <textarea
                  className={`${inputClass} min-h-20 resize-y`}
                  value={form.projectionDisclaimer}
                  onChange={(e) => set('projectionDisclaimer', e.target.value)}
                />
              </Field>
              <Field label="Location">
                <input
                  className={inputClass}
                  value={form.location}
                  onChange={(e) => set('location', e.target.value)}
                />
              </Field>
              <Field
                label="Offer opens"
                hint="Members can discover and own this opportunity from this date."
              >
                <input
                  type="date"
                  className={inputClass}
                  value={form.memberAvailabilityDate}
                  onChange={(e) => set('memberAvailabilityDate', e.target.value)}
                />
              </Field>
              <Field
                label="Offer closes"
                hint="Members cannot own this opportunity after this date."
              >
                <input
                  type="date"
                  className={inputClass}
                  value={form.offerClosesAt}
                  onChange={(e) => set('offerClosesAt', e.target.value)}
                />
              </Field>
              <Field
                label="Deal start date"
                hint="Scheduled start for new deals. Existing member payout schedules remain unchanged."
              >
                <input
                  type="date"
                  className={inputClass}
                  value={form.commencementDate}
                  onChange={(e) => set('commencementDate', e.target.value)}
                />
              </Field>
              <Field
                label="Actual deployment date"
                hint="Observed date the deal was deployed. This does not recalculate existing maturity or payouts."
              >
                <input
                  type="date"
                  className={inputClass}
                  value={form.actualDeploymentAt}
                  onChange={(e) => set('actualDeploymentAt', e.target.value)}
                />
              </Field>
            </Section>
            <Section
              id="lifecycle"
              title="Asset lifecycle"
              description="Use this for physical assets that become operational after funding closes."
            >
              <label className="flex items-center gap-3 text-sm font-medium sm:col-span-2">
                <input
                  type="checkbox"
                  checked={form.assetLifecycleEnabled}
                  onChange={(e) => set('assetLifecycleEnabled', e.target.checked)}
                />
                Enable asset lifecycle and activation-gated distributions
              </label>
              {form.assetLifecycleEnabled ? (
                <>
                  <Field label="Current lifecycle stage">
                    <select
                      className={inputClass}
                      value={form.assetLifecycleStatus}
                      onChange={(e) =>
                        set(
                          'assetLifecycleStatus',
                          e.target.value as FormState['assetLifecycleStatus'],
                        )
                      }
                    >
                      <option value="FUNDING">Funding</option>
                      <option value="ACQUISITION_IN_PROGRESS">Acquisition in progress</option>
                      <option value="ASSET_ACQUIRED">Asset acquired</option>
                      <option value="COMPLIANCE_IN_PROGRESS">Compliance in progress</option>
                      <option value="OPERATOR_SETUP">Operator / lease setup</option>
                      <option value="OPERATIONAL">Operational</option>
                      <option value="DISTRIBUTIONS_ACTIVE">Distributions active</option>
                      <option value="ASSET_SOLD">Asset sold</option>
                    </select>
                  </Field>
                  <Field label="Funding closed">
                    <input
                      type="date"
                      className={inputClass}
                      value={form.fundingClosedAt}
                      onChange={(e) => set('fundingClosedAt', e.target.value)}
                    />
                  </Field>
                  <Field label="Asset acquired">
                    <input
                      type="date"
                      className={inputClass}
                      value={form.assetAcquiredAt}
                      onChange={(e) => set('assetAcquiredAt', e.target.value)}
                    />
                  </Field>
                  <Field label="Operational since">
                    <input
                      type="date"
                      className={inputClass}
                      value={form.operationalAt}
                      onChange={(e) => set('operationalAt', e.target.value)}
                    />
                  </Field>
                  <Field
                    label="Distribution start"
                    hint="Saving this date creates the same earnings schedule for every owner."
                  >
                    <input
                      type="date"
                      className={inputClass}
                      value={form.distributionStartAt}
                      onChange={(e) => set('distributionStartAt', e.target.value)}
                    />
                  </Field>
                  <Field label="Expected activation minimum days">
                    <input
                      type="number"
                      min="1"
                      className={inputClass}
                      value={form.expectedActivationMinDays}
                      onChange={(e) => set('expectedActivationMinDays', e.target.value)}
                    />
                  </Field>
                  <Field label="Expected activation maximum days">
                    <input
                      type="number"
                      min="1"
                      className={inputClass}
                      value={form.expectedActivationMaxDays}
                      onChange={(e) => set('expectedActivationMaxDays', e.target.value)}
                    />
                  </Field>
                  <Field label="Current milestone" wide>
                    <input
                      className={inputClass}
                      value={form.currentMilestone}
                      onChange={(e) => set('currentMilestone', e.target.value)}
                    />
                  </Field>
                  <Field label="Next milestone" wide>
                    <input
                      className={inputClass}
                      value={form.nextMilestone}
                      onChange={(e) => set('nextMilestone', e.target.value)}
                    />
                  </Field>
                </>
              ) : null}
            </Section>
            {opportunityId && form.assetLifecycleEnabled ? (
              <OpportunityUpdatesPanel opportunityId={opportunityId} />
            ) : null}
            <Section
              id="interest"
              title="Interest / pre-launch"
              description="Use this for opportunities that gather interest before funding opens."
            >
              <label className="flex items-center gap-3 text-sm font-medium sm:col-span-2">
                <input
                  type="checkbox"
                  checked={form.interestModeEnabled}
                  onChange={(e) => set('interestModeEnabled', e.target.checked)}
                />
                Enable interest stage
              </label>
              {form.interestModeEnabled ? (
                <>
                  <label className="flex items-center gap-3 text-sm font-medium sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={form.hideInterestFromDashboard}
                      onChange={(e) => set('hideInterestFromDashboard', e.target.checked)}
                    />
                    Hide this interest opportunity from the member dashboard
                  </label>
                  <Field label="Interest currency">
                    <select
                      className={inputClass}
                      value={form.interestCurrency}
                      onChange={(e) =>
                        set('interestCurrency', e.target.value as 'NGN' | 'GBP' | 'USD')
                      }
                    >
                      <option value="NGN">Nigerian naira (NGN)</option>
                      <option value="GBP">British pound (GBP)</option>
                      <option value="USD">US dollar (USD)</option>
                    </select>
                  </Field>
                  <Field label={`Interest target amount (${form.interestCurrency})`}>
                    <input
                      type="number"
                      min="0"
                      className={inputClass}
                      value={form.interestTargetAmount}
                      onChange={(e) => set('interestTargetAmount', e.target.value)}
                      placeholder="100000000"
                    />
                  </Field>
                  <Field label="Interest acknowledgement" wide>
                    <textarea
                      className={`${inputClass} min-h-20 resize-y`}
                      value={form.interestAcknowledgementText}
                      onChange={(e) => set('interestAcknowledgementText', e.target.value)}
                    />
                  </Field>
                  <div className="rounded-xl border p-4 sm:col-span-2">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold">Custom interest questions</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          When added, these replace the standard capital and readiness questions.
                          Mark one question as the participation amount to include it in progress.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="rounded-lg border px-3 py-2 text-xs font-semibold"
                        onClick={() =>
                          set('interestQuestions', [
                            ...form.interestQuestions,
                            {
                              id: crypto.randomUUID(),
                              label: '',
                              options: ['', ''],
                              required: true,
                              answerType: 'options',
                            },
                          ])
                        }
                      >
                        Add question
                      </button>
                    </div>
                    <div className="mt-4 grid gap-4">
                      {form.interestQuestions.map((question, questionIndex) => (
                        <div key={question.id} className="rounded-xl bg-muted/30 p-4">
                          <div className="flex gap-2">
                            <input
                              className={`${inputClass} flex-1`}
                              value={question.label}
                              maxLength={240}
                              placeholder="Question, e.g. Which type of store would you prefer?"
                              onChange={(event) =>
                                set(
                                  'interestQuestions',
                                  form.interestQuestions.map((item, index) =>
                                    index === questionIndex
                                      ? { ...item, label: event.target.value }
                                      : item,
                                  ),
                                )
                              }
                            />
                            <button
                              type="button"
                              className="rounded-lg border px-3 text-xs font-semibold text-red-600"
                              onClick={() =>
                                set(
                                  'interestQuestions',
                                  form.interestQuestions.filter(
                                    (_, index) => index !== questionIndex,
                                  ),
                                )
                              }
                            >
                              Remove
                            </button>
                          </div>
                          <label className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
                            Answer format
                            <select
                              className={`${inputClass} w-auto min-w-44`}
                              value={question.answerType ?? 'options'}
                              onChange={(event) =>
                                set(
                                  'interestQuestions',
                                  form.interestQuestions.map((item, index) =>
                                    index === questionIndex
                                      ? {
                                          ...item,
                                          answerType: event.target.value as
                                            'options' | 'options_with_text' | 'text',
                                          options:
                                            event.target.value === 'text'
                                              ? []
                                              : item.options.length >= 2
                                                ? item.options
                                                : ['', ''],
                                          purpose:
                                            event.target.value === 'options' ? item.purpose : null,
                                          amountOptions:
                                            event.target.value === 'options'
                                              ? item.amountOptions
                                              : [],
                                        }
                                      : item,
                                  ),
                                )
                              }
                            >
                              <option value="options">Options only</option>
                              <option value="options_with_text">Options + own answer</option>
                              <option value="text">Written answer only</option>
                            </select>
                          </label>
                          <label className="mt-3 flex items-center gap-2 text-xs font-semibold">
                            <input
                              type="checkbox"
                              disabled={(question.answerType ?? 'options') !== 'options'}
                              checked={question.purpose === 'participation_amount'}
                              onChange={(event) =>
                                set(
                                  'interestQuestions',
                                  form.interestQuestions.map((item, index) =>
                                    index === questionIndex
                                      ? {
                                          ...item,
                                          required: event.target.checked ? true : item.required,
                                          purpose: event.target.checked
                                            ? 'participation_amount'
                                            : null,
                                          amountOptions: event.target.checked
                                            ? item.options.map(suggestAmountOption)
                                            : [],
                                        }
                                      : item,
                                  ),
                                )
                              }
                            />
                            This question asks how much the member may participate with (
                            {form.interestCurrency})
                          </label>
                          {(question.answerType ?? 'options') !== 'text' ? (
                            <div className="mt-3 grid gap-2">
                              {question.options.map((option, optionIndex) => (
                                <div
                                  className="flex flex-wrap gap-2"
                                  key={`${question.id}-${optionIndex}`}
                                >
                                  <input
                                    className={`${inputClass} min-w-48 flex-1`}
                                    value={option}
                                    placeholder={`Option ${optionIndex + 1}`}
                                    onChange={(event) =>
                                      set(
                                        'interestQuestions',
                                        form.interestQuestions.map((item, index) =>
                                          index === questionIndex
                                            ? {
                                                ...item,
                                                options: item.options.map((value, currentIndex) =>
                                                  currentIndex === optionIndex
                                                    ? event.target.value
                                                    : value,
                                                ),
                                              }
                                            : item,
                                        ),
                                      )
                                    }
                                  />
                                  {question.purpose === 'participation_amount' ? (
                                    <>
                                      <input
                                        type="number"
                                        min="1"
                                        aria-label={`Amount for ${option || `option ${optionIndex + 1}`}`}
                                        placeholder="Amount; blank = custom"
                                        className={`${inputClass} w-44`}
                                        value={question.amountOptions?.[optionIndex]?.amount ?? ''}
                                        onChange={(event) =>
                                          set(
                                            'interestQuestions',
                                            form.interestQuestions.map((item, index) =>
                                              index === questionIndex
                                                ? {
                                                    ...item,
                                                    amountOptions: item.options.map(
                                                      (_, currentIndex) =>
                                                        currentIndex === optionIndex
                                                          ? {
                                                              amount: event.target.value
                                                                ? Number(event.target.value)
                                                                : null,
                                                              minimum: event.target.value
                                                                ? (item.amountOptions?.[
                                                                    currentIndex
                                                                  ]?.minimum ?? false)
                                                                : false,
                                                            }
                                                          : (item.amountOptions?.[currentIndex] ?? {
                                                              amount: null,
                                                              minimum: false,
                                                            }),
                                                    ),
                                                  }
                                                : item,
                                            ),
                                          )
                                        }
                                      />
                                      <label className="flex items-center gap-1 text-xs">
                                        <input
                                          type="checkbox"
                                          disabled={
                                            question.amountOptions?.[optionIndex]?.amount == null
                                          }
                                          checked={
                                            question.amountOptions?.[optionIndex]?.minimum ?? false
                                          }
                                          onChange={(event) =>
                                            set(
                                              'interestQuestions',
                                              form.interestQuestions.map((item, index) =>
                                                index === questionIndex
                                                  ? {
                                                      ...item,
                                                      amountOptions: item.options.map(
                                                        (_, currentIndex) =>
                                                          currentIndex === optionIndex
                                                            ? {
                                                                amount:
                                                                  item.amountOptions?.[currentIndex]
                                                                    ?.amount ?? null,
                                                                minimum: event.target.checked,
                                                              }
                                                            : (item.amountOptions?.[
                                                                currentIndex
                                                              ] ?? {
                                                                amount: null,
                                                                minimum: false,
                                                              }),
                                                      ),
                                                    }
                                                  : item,
                                              ),
                                            )
                                          }
                                        />
                                        Minimum (+)
                                      </label>
                                    </>
                                  ) : null}
                                  <button
                                    type="button"
                                    disabled={question.options.length <= 2}
                                    className="rounded-lg border px-3 text-xs disabled:opacity-40"
                                    onClick={() =>
                                      set(
                                        'interestQuestions',
                                        form.interestQuestions.map((item, index) =>
                                          index === questionIndex
                                            ? {
                                                ...item,
                                                options: item.options.filter(
                                                  (_, currentIndex) => currentIndex !== optionIndex,
                                                ),
                                                amountOptions: item.amountOptions?.filter(
                                                  (_, currentIndex) => currentIndex !== optionIndex,
                                                ),
                                              }
                                            : item,
                                        ),
                                      )
                                    }
                                  >
                                    Delete
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-3 text-xs text-muted-foreground">
                              Members will type their answer in a text field.
                            </p>
                          )}
                          <div className="mt-3 flex items-center justify-between">
                            <label className="flex items-center gap-2 text-xs">
                              <input
                                type="checkbox"
                                disabled={question.purpose === 'participation_amount'}
                                checked={question.required}
                                onChange={(event) =>
                                  set(
                                    'interestQuestions',
                                    form.interestQuestions.map((item, index) =>
                                      index === questionIndex
                                        ? { ...item, required: event.target.checked }
                                        : item,
                                    ),
                                  )
                                }
                              />{' '}
                              Required
                            </label>
                            {(question.answerType ?? 'options') !== 'text' ? (
                              <button
                                type="button"
                                disabled={question.options.length >= 12}
                                className="rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-40"
                                onClick={() =>
                                  set(
                                    'interestQuestions',
                                    form.interestQuestions.map((item, index) =>
                                      index === questionIndex
                                        ? {
                                            ...item,
                                            options: [...item.options, ''],
                                            amountOptions:
                                              item.purpose === 'participation_amount'
                                                ? [
                                                    ...(item.amountOptions ?? []),
                                                    { amount: null, minimum: false },
                                                  ]
                                                : item.amountOptions,
                                          }
                                        : item,
                                    ),
                                  )
                                }
                              >
                                Add option
                              </button>
                            ) : null}
                          </div>
                        </div>
                      ))}
                      {!form.interestQuestions.length ? (
                        <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                          No custom questions. Members will see the standard interest questions.
                        </p>
                      ) : null}
                    </div>
                  </div>
                </>
              ) : null}
            </Section>
            <Section
              id="rollover"
              title="Member profit rollover"
              description="Enable this only when members may choose to add approved monthly profit to their contribution."
            >
              <label className="flex gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.rolloverAllowed}
                  onChange={(e) => set('rolloverAllowed', e.target.checked)}
                />
                Let members choose whether approved monthly profit is paid to their wallet or rolled
                into their contribution
              </label>
            </Section>
            <Section
              id="media"
              title="Cover image"
              description="One optimised image used across the member app."
            >
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-sm">
                <MdFileUpload />
                {uploading ? 'Optimizing and uploading…' : 'Choose JPEG, PNG, WebP or AVIF'}
                <input
                  hidden
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={uploading}
                  onChange={(e) => upload(e.target.files?.[0])}
                />
              </label>
              <Field label="Image alt text" wide>
                <input
                  className={inputClass}
                  value={form.imageAlt}
                  onChange={(e) => set('imageAlt', e.target.value)}
                />
              </Field>
            </Section>
          </div>
        </div>
        <dialog
          ref={previewDialogRef}
          aria-labelledby="opportunity-preview-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) event.currentTarget.close();
          }}
          className="m-auto max-h-[min(90dvh,960px)] w-[min(760px,calc(100vw-2rem))] max-w-none overflow-y-auto rounded-2xl border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/60"
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-card px-5 py-4">
            <h2
              id="opportunity-preview-title"
              className="flex items-center gap-2 text-sm font-semibold"
            >
              <CircleHelp className="size-4 text-brand" /> Member preview
            </h2>
            <button
              type="button"
              onClick={() => previewDialogRef.current?.close()}
              aria-label="Close preview"
              className="grid size-9 place-items-center rounded-xl border text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <X className="size-4" />
            </button>
          </div>
          {form.imageUrl ? (
            <div className="relative aspect-[16/9]">
              <Image
                src={form.imageUrl}
                alt={form.imageAlt || ''}
                fill
                className="object-cover"
                unoptimized
              />
            </div>
          ) : (
            <div className="flex aspect-[16/9] items-center justify-center bg-muted text-sm text-muted-foreground">
              Cover image preview
            </div>
          )}
          <div className="space-y-6 p-6">
            <div>
              <p className="text-xs font-bold uppercase text-brand">
                {form.category || 'Sector / industry'}
              </p>
              <h2 className="mt-2 text-2xl font-semibold">{form.title || 'Opportunity title'}</h2>
              <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">
                {form.summary || 'Member-facing summary will appear here.'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Fact label="Unit price" value={money(Math.round((Number(form.price) || 0) * 100))} />
              <Fact label="Projected profit" value={money(projection.profit)} />
              <Fact
                label="Return schedule"
                value={(form.returnSchedule ?? 'MONTHLY').replaceAll('_', ' ').toLowerCase()}
              />
              <Fact
                label="Duration"
                value={
                  form.termType === 'LIFE_OF_ASSET'
                    ? 'Life of asset'
                    : form.durationValue
                      ? `${form.durationValue} ${(form.durationUnit ?? 'MONTHS').toLowerCase()}`
                      : '—'
                }
              />
              {projection.monthly != null && (
                <Fact label="Projected monthly profit" value={money(projection.monthly)} />
              )}
            </div>
            {form.about && <PreviewText title="About" text={form.about} />}{' '}
            {form.agreement && <PreviewText title="Agreement" text={form.agreement} />}{' '}
            {projection.nextPrincipal != null && (
              <div className="rounded-xl bg-brand/5 p-4 text-sm">
                <p className="font-semibold">Member rollover illustration</p>
                <p className="mt-1 text-muted-foreground">
                  Next principal: {money(projection.nextPrincipal)} · Next projected profit:{' '}
                  {money(projection.nextProfit ?? 0)}
                </p>
              </div>
            )}
          </div>
        </dialog>
      </div>
    </DashboardShell>
  );
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  const Icon =
    {
      details: FileText,
      terms: CalendarDays,
      lifecycle: Layers3,
      interest: ClipboardList,
      rollover: Repeat2,
      media: ImageIcon,
    }[id] ?? SlidersHorizontal;
  return (
    <section
      id={id}
      className="scroll-mt-20 rounded-2xl border bg-card p-5 shadow-sm sm:p-6 xl:scroll-mt-56"
    >
      <div className="mb-5 flex items-start gap-3 border-b pb-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
          <Icon className="size-[18px]" strokeWidth={1.9} />
        </span>
        <div>
          <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </div>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}
function Field({
  label,
  hint,
  wide = false,
  children,
}: {
  label: string;
  hint?: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={`grid gap-1.5 text-xs font-medium ${wide ? 'sm:col-span-2' : ''}`}>
      <span>{label}</span>
      {hint ? (
        <span className="text-[11px] font-normal leading-4 text-muted-foreground">{hint}</span>
      ) : null}
      {children}
    </label>
  );
}
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border p-3">
      <p className="text-[10px] font-bold uppercase text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-semibold capitalize">{value}</p>
    </div>
  );
}
function PreviewText({ title, text }: { title: string; text: string }) {
  return (
    <section>
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{text}</p>
    </section>
  );
}

function suggestAmountOption(label: string): { amount: number | null; minimum: boolean } {
  const match = label.match(/\d[\d,]*(?:\.\d+)?/);
  const amount = match ? Number(match[0].replaceAll(',', '')) : null;
  return {
    amount: amount && Number.isSafeInteger(amount) ? amount : null,
    minimum: label.includes('+'),
  };
}
