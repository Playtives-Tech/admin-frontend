'use client';

import Link from 'next/link';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  MdAddBusiness,
  MdArrowBack,
  MdEmail,
  MdPhone,
  MdPublic,
  MdLock,
  MdLockOpen,
  MdCheckCircle,
  MdCloudUpload,
  MdRadioButtonUnchecked,
  MdPersonOutline,
  MdReceiptLong,
  MdAccountBalanceWallet,
  MdPieChartOutline,
} from 'react-icons/md';
import { DashboardShell } from '@/components/dashboard/shell';
import { useAuth } from '@/components/providers/auth-provider';
import { notify } from '@/lib/notify';
import {
  getMember,
  getMemberWallet,
  creditMemberBalance,
  debitMemberBalance,
  getMemberTransactionHistory,
  type AdminMember,
  type AdminWalletSummary,
  type MemberTransactionHistoryItem,
  updateMembershipStatus,
  updateMemberStatus,
} from '@/lib/services/member-operations-service';
import {
  acquisitionService,
  hasVariableProjectedDistribution,
  projectedDistributionLabel,
  projectedDistributionSupportingText,
  projectedReturnForAcquisition,
  type AdminAcquisition,
} from '@/lib/services/acquisition-service';
import { opportunityService, type Opportunity } from '@/lib/services/opportunity-service';

const money = (value: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(value / 100);

function addMonths(value: Date, months: number): Date {
  const result = new Date(value);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

function endOfLagosDay(value: Date): Date {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate(), 22, 55));
}

function monthlyAssignmentSchedule(opportunity: Opportunity | null) {
  if (!opportunity || opportunity.termType !== 'FIXED_TERM' || opportunity.returnSchedule !== 'MONTHLY')
    return null;
  const startValue = opportunity.assetLifecycleEnabled ? opportunity.distributionStartAt : opportunity.commencementDate;
  const duration = opportunity.durationValue ?? opportunity.durationMonths;
  if (!startValue || !duration) return null;
  const start = new Date(startValue);
  if (Number.isNaN(start.getTime())) return null;
  const endDate = new Date(start);
  const unit = opportunity.durationUnit ?? 'MONTHS';
  if (unit === 'DAYS') endDate.setUTCDate(endDate.getUTCDate() + duration);
  else endDate.setTime(addMonths(start, unit === 'YEARS' ? duration * 12 : duration).getTime());
  const end = endOfLagosDay(endDate);
  const futureDates: Date[] = [];
  for (let month = 1; month <= 1200; month += 1) {
    const candidate = addMonths(start, month);
    if (candidate.getTime() >= end.getTime()) break;
    const dueDate = endOfLagosDay(candidate);
    if (dueDate.getTime() > Date.now()) futureDates.push(dueDate);
  }
  if (end.getTime() > Date.now() && !futureDates.some((date) => date.getTime() === end.getTime()))
    futureDates.push(end);
  return { start, end, futureDates };
}

const scheduleDate = (value: Date) =>
  new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' }).format(value);
const HISTORY_PAGE_SIZE = 10;
const OWNERSHIP_PAGE_SIZE = 8;

export default function MemberDetailPage(): React.JSX.Element {
  const { user } = useAuth();
  const isSuperAdmin = user?.roles.includes('SUPER_ADMIN') ?? false;
  const { id } = useParams<{ id: string }>();
  const [member, setMember] = useState<AdminMember | null>(null);
  const [wallet, setWallet] = useState<AdminWalletSummary | null>(null);
  const [ownerships, setOwnerships] = useState<AdminAcquisition[]>([]);
  const [transactionHistory, setTransactionHistory] = useState<MemberTransactionHistoryItem[]>([]);
  const [historyFilter, setHistoryFilter] = useState<
    'ALL' | MemberTransactionHistoryItem['category']
  >('ALL');
  const [historyPage, setHistoryPage] = useState(1);
  const [ownershipPage, setOwnershipPage] = useState(1);
  const [activeSection, setActiveSection] = useState('account');
  const [savingStatus, setSavingStatus] = useState(false);
  const [selectedMemberStatus, setSelectedMemberStatus] = useState<
    AdminMember['memberStatus'] | ''
  >('');
  const [memberStatusReason, setMemberStatusReason] = useState('');
  const [savingMemberStatus, setSavingMemberStatus] = useState(false);
  const [creditAmount, setCreditAmount] = useState('');
  const [creditReference, setCreditReference] = useState('');
  const [creditReason, setCreditReason] = useState('');
  const [creditReceipt, setCreditReceipt] = useState<File | null>(null);
  const [creditIsFake, setCreditIsFake] = useState(false);
  const [crediting, setCrediting] = useState(false);
  const [debitAmount, setDebitAmount] = useState('');
  const [debitReference, setDebitReference] = useState('');
  const [debitReason, setDebitReason] = useState('');
  const [debitConfirmed, setDebitConfirmed] = useState(false);
  const [debiting, setDebiting] = useState(false);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [assignmentOpportunityId, setAssignmentOpportunityId] = useState('');
  const [assignmentUnits, setAssignmentUnits] = useState('1');
  const [assignmentAmount, setAssignmentAmount] = useState('');
  const [assignmentReference, setAssignmentReference] = useState('');
  const [assignmentNote, setAssignmentNote] = useState('');
  const [assignmentRollover, setAssignmentRollover] = useState<'PAYOUT' | 'COMPOUND'>('PAYOUT');
  const [assignmentRemainingMonths, setAssignmentRemainingMonths] = useState('');
  const [assignmentReturnRate, setAssignmentReturnRate] = useState('');
  const [assignmentConfirmed, setAssignmentConfirmed] = useState(false);
  const [assignmentIsFake, setAssignmentIsFake] = useState(false);
  const [allowWithoutWalletBalance, setAllowWithoutWalletBalance] = useState(false);
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    void Promise.all([
      getMember(id),
      getMemberWallet(id),
      acquisitionService.list(),
      opportunityService.list(),
      getMemberTransactionHistory(id),
    ])
      .then(([memberResult, walletResult, allOwnerships, opportunityResults, history]) => {
        setMember(memberResult);
        setSelectedMemberStatus(memberResult.memberStatus);
        setWallet(walletResult);
        setOwnerships(allOwnerships.filter((item) => item.userId._id === id));
        setOpportunities(opportunityResults.filter(isManuallyAssignable));
        setTransactionHistory(history);
      })
      .catch(() => notify.error('Could not load this member'));
  }, [id]);

  const totals = useMemo(
    () => ({
      invested: ownerships.reduce((total, item) => total + item.amountMinorUnits, 0),
      expected: ownerships.reduce(
        (total, item) =>
          total +
          (hasVariableProjectedDistribution(item) ? 0 : projectedReturnForAcquisition(item)),
        0,
      ),
    }),
    [ownerships],
  );
  const selectedOpportunity = useMemo(
    () => opportunities.find((item) => item._id === assignmentOpportunityId) ?? null,
    [assignmentOpportunityId, opportunities],
  );
  const assignmentSchedule = useMemo(
    () => monthlyAssignmentSchedule(selectedOpportunity),
    [selectedOpportunity],
  );
  const assignmentCanRollover =
    selectedOpportunity?.rolloverAllowed && selectedOpportunity.opportunityStructure === 'CO_FUNDING';
  const kycCompletedSteps = member
    ? Number.isInteger(member.kycCompletedSteps)
      ? member.kycCompletedSteps
      : [member.bvnVerifiedAt, member.ninVerifiedAt, member.phoneVerifiedAt].filter(Boolean).length
    : 0;
  const kycComplete = kycCompletedSteps === 3;
  const visibleHistory = useMemo(
    () =>
      historyFilter === 'ALL'
        ? transactionHistory
        : transactionHistory.filter((item) => item.category === historyFilter),
    [historyFilter, transactionHistory],
  );
  const historyPageCount = Math.max(1, Math.ceil(visibleHistory.length / HISTORY_PAGE_SIZE));
  const ownershipPageCount = Math.max(1, Math.ceil(ownerships.length / OWNERSHIP_PAGE_SIZE));
  const pagedHistory = visibleHistory.slice((historyPage - 1) * HISTORY_PAGE_SIZE, historyPage * HISTORY_PAGE_SIZE);
  const pagedOwnerships = ownerships.slice((ownershipPage - 1) * OWNERSHIP_PAGE_SIZE, ownershipPage * OWNERSHIP_PAGE_SIZE);
  const refreshTransactionHistory = async (): Promise<void> => {
    setTransactionHistory(await getMemberTransactionHistory(id));
  };
  const changeStatus = async () => {
    if (!member) return;
    const status = member.status === 'active' ? 'suspended' : 'active';
    setSavingStatus(true);
    try {
      const updated = await updateMemberStatus(member._id, status);
      setMember((current) => (current ? { ...current, ...updated } : updated));
      notify.success(status === 'active' ? 'Member reactivated' : 'Member suspended');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not update member status');
    } finally {
      setSavingStatus(false);
    }
  };
  const changeMembershipStatus = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!member || !selectedMemberStatus || selectedMemberStatus === member.memberStatus) return;
    const reason = memberStatusReason.trim();
    if (reason.length < 3) {
      notify.error('Enter a short reason for changing the membership status');
      return;
    }
    if (
      !window.confirm(
        `Change ${member.name} from ${member.memberStatus} to ${selectedMemberStatus}?`,
      )
    )
      return;
    setSavingMemberStatus(true);
    try {
      const updated = await updateMembershipStatus(member._id, {
        memberStatus: selectedMemberStatus,
        reason,
      });
      setMember(updated);
      setSelectedMemberStatus(updated.memberStatus);
      setMemberStatusReason('');
      await refreshTransactionHistory();
      notify.success(`Membership status changed to ${updated.memberStatus}`);
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not update membership status');
    } finally {
      setSavingMemberStatus(false);
    }
  };
  const creditBalance = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountMinorUnits = Math.round(Number(creditAmount) * 100);
    const reference = creditReference.trim();
    if (!Number.isSafeInteger(amountMinorUnits) || amountMinorUnits < 1 || !reference) {
      notify.error('Enter a valid credit amount and a unique reference');
      return;
    }
    if (!creditReceipt) {
      notify.error('Attach the payment confirmation screenshot or receipt');
      return;
    }
    setCrediting(true);
    try {
      if (creditReason.trim().length < 3) {
        notify.error('Enter the reason or payment context for this credit');
        return;
      }
      setWallet(
        await creditMemberBalance(id, {
          amountMinorUnits,
          reference,
          reason: creditReason.trim(),
          receipt: creditReceipt,
          isFake: creditIsFake,
        }),
      );
      setCreditAmount('');
      setCreditReference('');
      setCreditReason('');
      setCreditReceipt(null);
      setCreditIsFake(false);
      form.reset();
      await refreshTransactionHistory();
      notify.success('Member wallet balance credited');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not credit the member balance');
    } finally {
      setCrediting(false);
    }
  };
  const debitBalance = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const amountMinorUnits = Math.round(Number(debitAmount) * 100);
    const reference = debitReference.trim();
    const reason = debitReason.trim();
    if (!Number.isSafeInteger(amountMinorUnits) || amountMinorUnits < 1 || !reference) {
      notify.error('Enter a valid debit amount and a unique reference');
      return;
    }
    if (reason.length < 3) {
      notify.error('Enter a clear reason for this wallet debit');
      return;
    }
    if (amountMinorUnits > (wallet?.totalAvailableBalanceMinorUnits ?? 0)) {
      notify.error('The debit amount exceeds the member’s available wallet balance');
      return;
    }
    if (!debitConfirmed) {
      notify.error('Confirm that you have reviewed this wallet debit');
      return;
    }
    setDebiting(true);
    try {
      setWallet(await debitMemberBalance(id, { amountMinorUnits, reference, reason }));
      setDebitAmount('');
      setDebitReference('');
      setDebitReason('');
      setDebitConfirmed(false);
      await refreshTransactionHistory();
      notify.success('Member wallet balance debited');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not debit the member balance');
    } finally {
      setDebiting(false);
    }
  };
  const chooseAssignmentOpportunity = (opportunityId: string): void => {
    const opportunity = opportunities.find((item) => item._id === opportunityId);
    setAssignmentOpportunityId(opportunityId);
    setAssignmentUnits('1');
    setAssignmentAmount(opportunity ? String(opportunity.pricePerUnitMinorUnits / 100) : '');
    setAssignmentRollover('PAYOUT');
    setAssignmentRemainingMonths(String(monthlyAssignmentSchedule(opportunity ?? null)?.futureDates.length || ''));
    setAssignmentReturnRate('');
    setAssignmentConfirmed(false);
    setAllowWithoutWalletBalance(false);
  };
  const changeAssignmentUnits = (value: string): void => {
    setAssignmentUnits(value);
    const units = Number(value);
    if (selectedOpportunity && Number.isInteger(units) && units > 0)
      setAssignmentAmount(String((selectedOpportunity.pricePerUnitMinorUnits * units) / 100));
  };
  const assignOwnership = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const units = Number(assignmentUnits);
    const amountMinorUnits = Math.round(Number(assignmentAmount) * 100);
    const reference = assignmentReference.trim();
    const remainingMonths = assignmentRemainingMonths.trim() === '' ? undefined : Number(assignmentRemainingMonths);
    const returnRateOverridePercent = assignmentReturnRate.trim() === '' ? undefined : Number(assignmentReturnRate);
    if (
      !selectedOpportunity ||
      !Number.isInteger(units) ||
      units < 1 ||
      units > selectedOpportunity.availableUnits ||
      !Number.isSafeInteger(amountMinorUnits) ||
      amountMinorUnits < 1 ||
      !reference ||
      (remainingMonths !== undefined && (!Number.isInteger(remainingMonths) || remainingMonths < 1)) ||
      (assignmentSchedule !== null && (remainingMonths === undefined || remainingMonths > assignmentSchedule.futureDates.length)) ||
      (returnRateOverridePercent !== undefined && (!Number.isFinite(returnRateOverridePercent) || returnRateOverridePercent < 0 || returnRateOverridePercent > 100)) ||
      !assignmentConfirmed
    ) {
      notify.error('Review the opportunity, available units, amount, and unique reference');
      return;
    }
    if (allowWithoutWalletBalance && assignmentNote.trim().length < 3) {
      notify.error('Add a note explaining the external purchase before bypassing the wallet balance check');
      return;
    }
    if (!allowWithoutWalletBalance && amountMinorUnits > (wallet?.totalAvailableBalanceMinorUnits ?? 0)) {
      notify.error('The member does not have enough available wallet balance for this ownership');
      return;
    }
    setAssigning(true);
    try {
      await acquisitionService.assignManual({
        userId: id,
        opportunityId: selectedOpportunity._id,
        units,
        amountMinorUnits,
        opportunityRevision: selectedOpportunity.revision,
        reference,
        note: assignmentNote.trim() || undefined,
        rolloverElection: assignmentRollover,
        isFake: assignmentIsFake,
        allowWithoutWalletBalance,
        remainingMonths,
        returnRateOverridePercent,
      });
      const [allOwnerships, opportunityResults] = await Promise.all([
        acquisitionService.list(),
        opportunityService.list(),
      ]);
      setOwnerships(allOwnerships.filter((item) => item.userId._id === id));
      setOpportunities(opportunityResults.filter(isManuallyAssignable));
      setAssignmentOpportunityId('');
      setAssignmentUnits('1');
      setAssignmentAmount('');
      setAssignmentReference('');
      setAssignmentNote('');
      setAssignmentRollover('PAYOUT');
      setAssignmentRemainingMonths('');
      setAssignmentReturnRate('');
      setAssignmentConfirmed(false);
      setAssignmentIsFake(false);
      setAllowWithoutWalletBalance(false);
      await refreshTransactionHistory();
      notify.success('Ownership assigned without debiting the member wallet');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not assign this ownership');
    } finally {
      setAssigning(false);
    }
  };

  return (
    <DashboardShell title="Member" description="Account details and ownership summary.">
      <div className="mx-auto max-w-6xl space-y-5">
        <Link
          href="/members"
          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <MdArrowBack className="size-4" /> Back to members
        </Link>
        {!member ? (
          <p className="text-sm text-muted-foreground">Loading member…</p>
        ) : (
          <>
            <nav aria-label="Member sections" className="sticky top-16 z-20 flex gap-2 overflow-x-auto rounded-xl border bg-background/95 p-2 shadow-sm backdrop-blur">
              {([
                ['account', 'Account', MdPersonOutline],
                ['activity', 'Transactions', MdReceiptLong],
                ['wallet-actions', 'Wallet actions', MdAccountBalanceWallet],
                ['assignment', 'Assign ownership', MdAddBusiness],
                ['ownerships', 'Ownerships', MdPieChartOutline],
              ] as const).filter(([key]) => isSuperAdmin || (key !== 'wallet-actions' && key !== 'assignment')).map(([key, label, Icon]) => (
                <button key={key} type="button" aria-current={activeSection === key ? 'page' : undefined} onClick={() => { setActiveSection(key); window.scrollTo({ top: 0 }); }} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand ${activeSection === key ? 'bg-brand text-white' : 'text-muted-foreground hover:bg-brand/10 hover:text-brand'}`}>
                  <Icon aria-hidden="true" className="size-4" />{label}
                </button>
              ))}
            </nav>

            {activeSection === 'account' && <>
            <section id="account" className="app-surface scroll-mt-36 flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-full bg-brand/10 text-base font-semibold text-brand">
                  {member.name.charAt(0)}
                </span>
                <div>
                  <h1 className="text-lg font-semibold">{member.name}</h1>
                  {member.memberCode ? (
                    <p className="mt-1 font-mono text-xs font-semibold text-brand">
                      {member.memberCode}
                    </p>
                  ) : null}
                  <span
                    className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      member.memberStatus === 'active'
                        ? 'bg-brand/10 text-brand'
                        : member.memberStatus === 'pending'
                          ? 'bg-amber-500/10 text-amber-700'
                          : 'bg-sky-500/10 text-sky-600'
                    }`}
                  >
                    {member.memberStatus === 'active'
                      ? 'Active member'
                      : member.memberStatus === 'pending'
                        ? member.participationAccessApproved
                          ? 'Pending · participation approved'
                          : 'Pending · participation locked'
                        : 'Community member'}
                  </span>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MdEmail />
                      {member.email}
                    </span>
                    {member.phone ? (
                      <span className="inline-flex items-center gap-1">
                        <MdPhone />
                        {member.phone}
                      </span>
                    ) : null}
                    {member.country ? (
                      <span className="inline-flex items-center gap-1">
                        <MdPublic />
                        {member.country}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
              <button
                disabled={savingStatus}
                onClick={() => void changeStatus()}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50"
              >
                {member.status === 'active' ? (
                  <MdLock className="size-4" />
                ) : (
                  <MdLockOpen className="size-4" />
                )}
                {member.status === 'active' ? 'Suspend member' : 'Reactivate member'}
              </button>
            </section>

            <section className="app-surface rounded-xl border p-5">
              <div>
                <h2 className="text-sm font-semibold">Membership access</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Community members cannot enter the dashboard, pending members have restricted
                  access, and active members have full member access.
                </p>
              </div>
              <form
                className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] lg:items-end"
                onSubmit={(event) => void changeMembershipStatus(event)}
              >
                <label className="grid gap-1.5 text-xs font-semibold">
                  Member status
                  <select
                    value={selectedMemberStatus}
                    onChange={(event) =>
                      setSelectedMemberStatus(event.target.value as AdminMember['memberStatus'])
                    }
                    className="h-10 rounded-lg border bg-background px-3 text-sm font-medium outline-none focus:border-brand"
                  >
                    <option value="community">Community</option>
                    <option value="pending">Pending</option>
                    <option value="active">Active</option>
                  </select>
                </label>
                <label className="grid gap-1.5 text-xs font-semibold">
                  Reason for change
                  <input
                    value={memberStatusReason}
                    onChange={(event) => setMemberStatusReason(event.target.value)}
                    placeholder="Why is this status being changed?"
                    maxLength={500}
                    className="h-10 rounded-lg border bg-background px-3 text-sm font-normal outline-none placeholder:text-muted-foreground focus:border-brand"
                  />
                </label>
                <button
                  type="submit"
                  disabled={
                    savingMemberStatus ||
                    !selectedMemberStatus ||
                    selectedMemberStatus === member.memberStatus
                  }
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-brand px-4 text-xs font-semibold text-white transition hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingMemberStatus ? 'Updating…' : 'Update status'}
                </button>
              </form>
              <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
                Members with active or completed ownerships cannot be moved back to community or
                pending status.
              </p>
            </section>

            <section className="app-surface rounded-xl border p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold">KYC verification</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    BVN, NIN, and Nigerian phone verification progress.
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    kycComplete
                      ? 'bg-emerald-500/10 text-emerald-600'
                      : 'bg-amber-500/10 text-amber-600'
                  }`}
                >
                  {kycCompletedSteps}/3 completed
                </span>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-brand transition-all"
                  style={{ width: `${(kycCompletedSteps / 3) * 100}%` }}
                />
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <KycStep label="BVN verified" verifiedAt={member.bvnVerifiedAt} />
                <KycStep label="NIN verified" verifiedAt={member.ninVerifiedAt} />
                <KycStep label="Phone verified" verifiedAt={member.phoneVerifiedAt} />
              </div>
            </section>

            <section className="grid gap-3 sm:grid-cols-4">
              <Metric
                label="Wallet balance"
                value={money(wallet?.totalAvailableBalanceMinorUnits ?? 0)}
              />
              <Metric label="Ownerships" value={String(ownerships.length)} />
              <Metric label="Amount invested" value={money(totals.invested)} />
              <Metric label="Fixed projected returns" value={money(totals.expected)} />
            </section>
            </>}

            {activeSection === 'activity' &&
            <section id="activity" className="app-surface scroll-mt-36 overflow-hidden rounded-xl border">
              <div className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Transaction history</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Deposits, wallet adjustments, ownership activity, payouts, and account actions.
                  </p>
                </div>
                <select
                  value={historyFilter}
                  onChange={(event) => {
                    setHistoryFilter(event.target.value as 'ALL' | MemberTransactionHistoryItem['category']);
                    setHistoryPage(1);
                  }}
                  className="h-9 rounded-lg border bg-background px-3 text-xs font-medium"
                  aria-label="Filter transaction history"
                >
                  <option value="ALL">All activity</option>
                  <option value="DEPOSIT">Deposits</option>
                  <option value="WITHDRAWAL">Withdrawals</option>
                  <option value="OWNERSHIP">Ownerships</option>
                  <option value="PAYOUT">Payouts</option>
                  <option value="WALLET">Wallet changes</option>
                  <option value="ACCOUNT">Account activity</option>
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] table-fixed text-left text-xs">
                  <colgroup>
                    <col className="w-[52%]" />
                    <col className="w-[15%]" />
                    <col className="w-[17%]" />
                    <col className="w-[16%]" />
                  </colgroup>
                  <thead className="border-b bg-muted/30 text-muted-foreground">
                    <tr>
                      {['Activity', 'Status', 'Amount', 'Date'].map((label) => (
                        <th key={label} className="px-4 py-3 font-medium">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {pagedHistory.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-foreground">{item.title}</p>
                          <p className="mt-0.5 text-muted-foreground">
                            {item.description ?? item.category}
                            {item.units != null
                              ? ` · ${item.units} unit${item.units === 1 ? '' : 's'}`
                              : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          {item.status ? (
                            <HistoryStatus status={item.status} />
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td
                          className={`px-4 py-3 font-semibold ${item.amountMinorUnits != null && item.amountMinorUnits < 0 ? 'text-red-600' : item.amountMinorUnits != null ? 'text-emerald-600' : ''}`}
                        >
                          <span className="block">
                            {item.amountMinorUnits == null ? '—' : money(item.amountMinorUnits)}
                          </span>
                          {item.balanceAfterMinorUnits != null ? (
                            <span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">
                              Balance {money(item.balanceAfterMinorUnits)}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {new Date(item.createdAt).toLocaleString('en-NG', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </td>
                      </tr>
                    ))}
                    {visibleHistory.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">
                          No matching activity yet.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              <ListPagination page={historyPage} pageCount={historyPageCount} total={visibleHistory.length} pageSize={HISTORY_PAGE_SIZE} onPageChange={setHistoryPage} />
            </section>}

            {isSuperAdmin && activeSection === 'wallet-actions' ? <section id="wallet-actions" className="app-surface scroll-mt-36 rounded-xl border border-red-500/25 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold">Debit member balance</h2>
                  <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">
                    Removes funds from the member’s available wallet balance. The adjustment is
                    permanently recorded with the administrator, reference, reason, and amount.
                  </p>
                </div>
                <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-600">
                  Available: {money(wallet?.totalAvailableBalanceMinorUnits ?? 0)}
                </span>
              </div>
              <form
                onSubmit={(event) => void debitBalance(event)}
                className="mt-4 grid gap-3 sm:grid-cols-2"
              >
                <label className="grid gap-1.5 text-xs font-semibold">
                  Amount (₦)
                  <input
                    required
                    min="0.01"
                    step="0.01"
                    type="number"
                    value={debitAmount}
                    onChange={(event) => setDebitAmount(event.target.value)}
                    placeholder="0.00"
                    className="h-10 rounded-lg border bg-background px-3 text-sm font-normal"
                  />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold">
                  Unique reference
                  <input
                    required
                    maxLength={150}
                    value={debitReference}
                    onChange={(event) => setDebitReference(event.target.value)}
                    placeholder="e.g. WALLET-ADJUSTMENT-20260916-001"
                    className="h-10 rounded-lg border bg-background px-3 text-sm font-normal"
                  />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold sm:col-span-2">
                  Reason for debit
                  <textarea
                    required
                    minLength={3}
                    maxLength={300}
                    value={debitReason}
                    onChange={(event) => setDebitReason(event.target.value)}
                    placeholder="Explain why funds are being removed from this wallet."
                    className="min-h-20 rounded-lg border bg-background px-3 py-2.5 text-sm font-normal"
                  />
                </label>
                <label className="flex items-start gap-2 rounded-lg bg-red-500/5 p-3 text-xs leading-5 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={debitConfirmed}
                    onChange={(event) => setDebitConfirmed(event.target.checked)}
                    className="mt-0.5 size-4 accent-red-600"
                  />
                  <span>
                    I have reviewed the member, amount, and reason. I understand this will reduce
                    the member’s available wallet balance immediately.
                  </span>
                </label>
                <button
                  disabled={debiting || !debitConfirmed}
                  className="h-10 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
                >
                  {debiting ? 'Debiting…' : 'Debit member balance'}
                </button>
              </form>
            </section> : null}

            {isSuperAdmin && activeSection === 'wallet-actions' ? <section className="app-surface rounded-xl border p-5">
              <h2 className="text-sm font-semibold">Credit member balance</h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Records an offline payment and credits the member’s wallet deposit balance
                immediately. Use a unique reference; the same reference cannot be applied twice.
              </p>
              <form
                onSubmit={(event) => void creditBalance(event)}
                className="mt-4 grid gap-3 sm:grid-cols-2"
              >
                <label className="grid gap-1.5 text-xs font-semibold">
                  Amount (₦)
                  <input
                    required
                    min="0.01"
                    step="0.01"
                    type="number"
                    value={creditAmount}
                    onChange={(event) => setCreditAmount(event.target.value)}
                    placeholder="0.00"
                    className="h-10 rounded-lg border bg-background px-3 text-sm font-normal"
                  />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold">
                  Unique reference
                  <input
                    required
                    maxLength={150}
                    value={creditReference}
                    onChange={(event) => setCreditReference(event.target.value)}
                    placeholder="e.g. OFFLINE-DEPOSIT-20260904-001"
                    className="h-10 rounded-lg border bg-background px-3 text-sm font-normal"
                  />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold sm:col-span-2">
                  Payment context
                  <input
                    required
                    maxLength={300}
                    value={creditReason}
                    onChange={(event) => setCreditReason(event.target.value)}
                    placeholder="e.g. Bank transfer confirmed by Finance"
                    className="h-10 rounded-lg border bg-background px-3 text-sm font-normal"
                  />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold sm:col-span-2">
                  Payment confirmation
                  <span className="flex min-h-20 cursor-pointer items-center gap-3 rounded-lg border border-dashed bg-background px-4 py-3 font-normal transition hover:border-brand/60 hover:bg-brand/[0.03]">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
                      <MdCloudUpload className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {creditReceipt?.name ?? 'Upload payment screenshot or receipt'}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-muted-foreground">
                        JPEG, PNG, WebP, or PDF · maximum 8 MB
                      </span>
                    </span>
                    <input
                      required
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(event) => setCreditReceipt(event.target.files?.[0] ?? null)}
                      className="sr-only"
                    />
                  </span>
                </label>
                <label className="flex items-start gap-2 text-xs leading-5 sm:col-span-2">
                  <input type="checkbox" checked={creditIsFake} onChange={(event) => setCreditIsFake(event.target.checked)} className="mt-1 size-4 accent-brand" />
                  <span>Mark as Internal for admin reporting. The wallet is credited normally, but this amount is excluded from genuine inflows.</span>
                </label>
                <button
                  disabled={crediting || !creditReceipt}
                  className="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60 sm:col-span-2"
                >
                  {crediting ? 'Crediting…' : 'Credit balance'}
                </button>
              </form>
            </section> : null}

            {isSuperAdmin && activeSection === 'assignment' ? <section id="assignment" className="app-surface rounded-xl border p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
                  <MdAddBusiness className="size-5" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold">Assign existing ownership</h2>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Use this for ownership purchased before the platform. Available units are
                    deducted immediately. The member’s wallet is never debited, even if it has enough
                    balance. Select the option below to skip the balance requirement for an external purchase.
                  </p>
                </div>
              </div>
              <form
                onSubmit={(event) => void assignOwnership(event)}
                className="mt-5 grid gap-4 sm:grid-cols-2"
              >
                <label className="grid gap-1.5 text-xs font-semibold sm:col-span-2">
                  Opportunity
                  <select
                    required
                    value={assignmentOpportunityId}
                    onChange={(event) => chooseAssignmentOpportunity(event.target.value)}
                    className="h-11 rounded-lg border bg-background px-3 text-sm font-normal"
                  >
                    <option value="">Select an opportunity</option>
                    {opportunities.map((opportunity) => (
                      <option key={opportunity._id} value={opportunity._id}>
                        {opportunity.title} — {opportunity.availableUnits} units available
                        {opportunity.rolloverAllowed && opportunity.opportunityStructure === 'CO_FUNDING'
                          ? ' · Rollover available'
                          : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1.5 text-xs font-semibold">
                  Units
                  <input
                    required
                    min="1"
                    max={selectedOpportunity?.availableUnits}
                    step="1"
                    type="number"
                    value={assignmentUnits}
                    onChange={(event) => changeAssignmentUnits(event.target.value)}
                    className="h-11 rounded-lg border bg-background px-3 text-sm font-normal"
                  />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold">
                  Recorded investment amount (₦)
                  <input
                    required
                    min="0"
                    step="0.01"
                    type="number"
                    value={assignmentAmount}
                    onChange={(event) => setAssignmentAmount(event.target.value)}
                    placeholder="0.00"
                    className="h-11 rounded-lg border bg-background px-3 text-sm font-normal"
                  />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold">
                  Unique assignment reference
                  <input
                    required
                    maxLength={150}
                    value={assignmentReference}
                    onChange={(event) => setAssignmentReference(event.target.value)}
                    placeholder="e.g. LEGACY-OWNERSHIP-2026-001"
                    className="h-11 rounded-lg border bg-background px-3 text-sm font-normal"
                  />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold">
                  How should this member receive profits?
                  <select
                    value={assignmentRollover}
                    disabled={!assignmentCanRollover}
                    onChange={(event) =>
                      setAssignmentRollover(event.target.value as 'PAYOUT' | 'COMPOUND')
                    }
                    className="h-11 rounded-lg border bg-background px-3 text-sm font-normal disabled:opacity-60"
                  >
                    <option value="PAYOUT">Pay profits to wallet</option>
                    {assignmentCanRollover ? (
                      <option value="COMPOUND">Rollover profits into the next term</option>
                    ) : null}
                  </select>
                  <span className="font-normal leading-5 text-muted-foreground">
                    {!selectedOpportunity
                      ? 'Select an opportunity to see its available profit options.'
                      : assignmentCanRollover
                        ? 'Choose separately for this member. Rollover compounds eligible profits instead of paying them to the wallet.'
                        : 'This opportunity does not allow rollover; profits are paid out.'}
                  </span>
                </label>
                <label className="grid gap-1.5 text-xs font-semibold">
                  Future monthly payouts for this member
                  <input type="number" min="1" max={assignmentSchedule?.futureDates.length}
                    step="1" required={assignmentSchedule !== null} value={assignmentRemainingMonths}
                    onChange={(event) => setAssignmentRemainingMonths(event.target.value)}
                    placeholder={assignmentSchedule ? 'Enter number of months' : 'Use opportunity schedule'}
                    className="h-11 rounded-lg border bg-background px-3 text-sm font-normal" />
                  <span className="font-normal leading-5 text-muted-foreground">
                    {assignmentSchedule
                      ? `${assignmentSchedule.futureDates.length} payout month${assignmentSchedule.futureDates.length === 1 ? '' : 's'} left. Enter a whole number from 1 to ${assignmentSchedule.futureDates.length}; 2 means this member receives the next 2 monthly payouts, then their position closes.`
                      : 'Select a fixed-term opportunity with monthly payouts to choose its remaining months.'}
                  </span>
                </label>
                {assignmentSchedule ? (
                  <div className="rounded-lg border bg-muted/40 px-4 py-3 text-xs leading-5 sm:col-span-2">
                    <p className="font-semibold">Opportunity schedule</p>
                    <p>Trade starts: {scheduleDate(assignmentSchedule.start)} · Trade ends: {scheduleDate(assignmentSchedule.end)}</p>
                    <p>Next payout: {assignmentSchedule.futureDates[0] ? scheduleDate(assignmentSchedule.futureDates[0]) : 'No future payouts'}</p>
                    <p>Last payout for this member: {Number(assignmentRemainingMonths) > 0 &&
                      Number(assignmentRemainingMonths) <= assignmentSchedule.futureDates.length
                      ? scheduleDate(assignmentSchedule.futureDates[Number(assignmentRemainingMonths) - 1])
                      : 'Choose a valid number of months'}</p>
                  </div>
                ) : null}
                <label className="grid gap-1.5 text-xs font-semibold">
                  Member return rate % (optional)
                  <input type="number" min="0" max="100" step="0.0001" value={assignmentReturnRate}
                    onChange={(event) => setAssignmentReturnRate(event.target.value)}
                    placeholder={selectedOpportunity ? String(selectedOpportunity.projectedReturnRatePercent) : 'Use opportunity rate'}
                    className="h-11 rounded-lg border bg-background px-3 text-sm font-normal" />
                  <span className="font-normal leading-5 text-muted-foreground">Overrides the rate for this member in percentage-based payout reviews. Exact manual amounts remain authoritative.</span>
                </label>
                <label className="grid gap-1.5 text-xs font-semibold sm:col-span-2">
                  Internal note
                  <textarea
                    maxLength={500}
                    rows={3}
                    value={assignmentNote}
                    onChange={(event) => setAssignmentNote(event.target.value)}
                    placeholder="Why this ownership is being entered manually"
                    className="rounded-lg border bg-background px-3 py-2.5 text-sm font-normal"
                  />
                </label>
                {selectedOpportunity ? (
                  <div className="rounded-lg bg-muted/40 px-4 py-3 text-xs leading-5 text-muted-foreground sm:col-span-2">
                    <span className="font-semibold text-foreground">Assignment summary:</span>{' '}
                    {assignmentUnits || 0} of {selectedOpportunity.availableUnits} available units.
                    Listed unit price is {money(selectedOpportunity.pricePerUnitMinorUnits)}. This action{' '}
                    {allowWithoutWalletBalance
                      ? 'does not require available wallet balance'
                      : `requires ${money(Math.round(Number(assignmentAmount) * 100) || 0)} in available wallet balance`}{' '}
                    and never debits it. Current available balance:{' '}
                    {money(wallet?.totalAvailableBalanceMinorUnits ?? 0)}.
                  </div>
                ) : null}
                <label className="flex items-start gap-2 text-xs leading-5 text-muted-foreground sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={assignmentConfirmed}
                    onChange={(event) => setAssignmentConfirmed(event.target.checked)}
                    className="mt-1 size-4 accent-brand"
                  />
                  <span>
                    I confirm this member previously purchased these units and the recorded amount
                    is correct. I understand the units will be removed from availability.
                  </span>
                </label>
                <label className="flex items-start gap-2 text-xs leading-5 sm:col-span-2">
                  <input type="checkbox" checked={assignmentIsFake} onChange={(event) => setAssignmentIsFake(event.target.checked)} className="mt-1 size-4 accent-brand" />
                  <span>Mark this ownership as Internal. It remains visible to the member but is excluded from genuine investment totals and future payouts.</span>
                </label>
                <label className="flex items-start gap-2 text-xs leading-5 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={allowWithoutWalletBalance}
                    onChange={(event) => setAllowWithoutWalletBalance(event.target.checked)}
                    className="mt-1 size-4 accent-brand"
                  />
                  <span><strong>Allow without deducting from balance.</strong> This also skips the available balance requirement. Use only for ownership already paid for outside Playtives, and explain the purchase in the internal note above. No money is added to or removed from the member’s wallet, and this does not mark the ownership as Internal.</span>
                </label>
                <div className="flex justify-end sm:col-span-2">
                  <button
                    disabled={
                      assigning ||
                      !selectedOpportunity ||
                      !assignmentConfirmed ||
                      (allowWithoutWalletBalance && assignmentNote.trim().length < 3) ||
                      (!allowWithoutWalletBalance &&
                        Math.round(Number(assignmentAmount) * 100) >
                          (wallet?.totalAvailableBalanceMinorUnits ?? 0))
                    }
                    className="h-10 rounded-lg bg-brand px-5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
                  >
                    {assigning ? 'Assigning…' : 'Assign ownership'}
                  </button>
                </div>
              </form>
            </section> : null}

            {activeSection === 'account' && <section className="app-surface rounded-xl border p-5">
              <h2 className="text-sm font-semibold">Next of Kin</h2>
              {member.nextOfKin ? (
                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <p>
                    <span className="text-muted-foreground">Name:</span> {member.nextOfKin.fullName}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Relationship:</span>{' '}
                    {member.nextOfKin.relationship}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Phone:</span> {member.nextOfKin.phone}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Email:</span>{' '}
                    {member.nextOfKin.email ?? '—'}
                  </p>
                  {member.nextOfKin.address ? (
                    <p className="sm:col-span-2">
                      <span className="text-muted-foreground">Address:</span>{' '}
                      {member.nextOfKin.address}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">No Next of Kin details added.</p>
              )}
            </section>}

            {activeSection === 'ownerships' &&
            <section id="ownerships" className="app-surface scroll-mt-36 rounded-xl border">
              <div className="border-b px-4 py-3">
                <h2 className="text-sm font-semibold">Ownerships</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Earnings are approved from the Payouts section after completion.
                </p>
              </div>
              <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b bg-muted/30 text-muted-foreground">
                  <tr>
                    {[
                      'Opportunity',
                      'Source',
                      'Units',
                      'Invested',
                      'Projected distribution',
                      'Status',
                      'Created',
                      'Maturity',
                    ].map((label) => (
                      <th key={label} className="px-4 py-3 font-medium">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pagedOwnerships.map((item) => (
                    <tr key={item._id}>
                      <td className="px-4 py-3 font-medium">{item.opportunityId.title}</td>
                      <td className="px-4 py-3">
                        <p>
                          {item.acquisitionSource === 'ADMIN_MANUAL'
                            ? 'Admin assigned'
                            : 'Wallet purchase'}
                        </p>
                        {item.assignmentReference ? (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {item.assignmentReference}
                          </p>
                        ) : null}
                        {item.assignmentNote ? (
                          <p
                            className="mt-0.5 max-w-48 truncate text-[11px] text-muted-foreground"
                            title={item.assignmentNote}
                          >
                            {item.assignmentNote}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">{item.units}</td>
                      <td className="px-4 py-3">{money(item.amountMinorUnits)}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-brand">{projectedDistributionLabel(item)}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {projectedDistributionSupportingText(item)}
                        </p>
                      </td>
                      <td className="px-4 py-3">{item.status.toLowerCase()}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(item.createdAt).toLocaleDateString('en-NG')}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {item.maturityAt
                          ? new Date(item.maturityAt).toLocaleDateString('en-NG')
                          : '—'}
                      </td>
                    </tr>
                  ))}
                  {ownerships.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">
                        This member has no ownerships yet.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
              </div>
              <ListPagination page={ownershipPage} pageCount={ownershipPageCount} total={ownerships.length} pageSize={OWNERSHIP_PAGE_SIZE} onPageChange={setOwnershipPage} />
            </section>}
          </>
        )}
      </div>
    </DashboardShell>
  );
}

function ListPagination({ page, pageCount, total, pageSize, onPageChange }: Readonly<{
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}>): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs text-muted-foreground">
      <span>{total === 0 ? 'No records' : `Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total}`}</span>
      <div className="flex items-center gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)} className="rounded-lg border px-3 py-2 font-semibold text-foreground disabled:opacity-40">Previous</button>
        <span aria-live="polite">Page {page} of {pageCount}</span>
        <button type="button" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)} className="rounded-lg border px-3 py-2 font-semibold text-foreground disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}

function KycStep({
  label,
  verifiedAt,
}: Readonly<{ label: string; verifiedAt: string | null }>): React.JSX.Element {
  const verified = Boolean(verifiedAt);
  return (
    <div className="flex items-center gap-2.5 rounded-lg bg-muted/40 p-3">
      {verified ? (
        <MdCheckCircle className="size-5 shrink-0 text-emerald-600" />
      ) : (
        <MdRadioButtonUnchecked className="size-5 shrink-0 text-muted-foreground" />
      )}
      <div>
        <p className="text-xs font-semibold">{label}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {verified ? 'Completed' : 'Not completed'}
        </p>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <article className="app-surface rounded-xl border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 text-base font-semibold">{value}</p>
    </article>
  );
}

function HistoryStatus({ status }: Readonly<{ status: string }>): React.JSX.Element {
  const positive = ['APPROVED', 'COMPLETED', 'SETTLED', 'ACTIVE'].includes(status);
  const negative = ['REJECTED', 'REVERSED'].includes(status);
  return (
    <span
      className={`rounded-full px-2 py-1 text-[10px] font-semibold ${positive ? 'bg-emerald-500/10 text-emerald-700' : negative ? 'bg-red-500/10 text-red-700' : 'bg-amber-500/10 text-amber-700'}`}
    >
      {status.toLowerCase().replaceAll('_', ' ')}
    </span>
  );
}

function isManuallyAssignable(opportunity: Opportunity): boolean {
  return (
    !opportunity.interestModeEnabled &&
    opportunity.availableUnits > 0 &&
    ['PUBLISHED', 'FUNDING_OPEN', 'ACTIVE'].includes(opportunity.status)
  );
}
