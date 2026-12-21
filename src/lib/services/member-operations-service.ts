import { api, downloadApiFile } from '@/lib/api';
import { type AdminDateRange, dateRangeSearchParams } from '@/lib/date-range';

export type AdminWalletSummary = Readonly<{
  id: string;
  currency: 'NGN';
  status: 'active' | 'locked';
  deposit: Readonly<{
    availableBalanceMinorUnits: number;
    pendingBalanceMinorUnits: number;
  }>;
  earnings: Readonly<{
    availableBalanceMinorUnits: number;
    lifetimeEarningsMinorUnits: number;
  }>;
  totalAvailableBalanceMinorUnits: number;
}>;

export type ActivityLog = Readonly<{
  _id: string;
  action: string;
  actorType: 'USER' | 'ADMIN' | 'SYSTEM';
  subjectType: string;
  subjectId: string;
  createdAt: string;
  metadata: Record<string, string | number | boolean | null>;
}>;

export type AdminMember = Readonly<{
  _id: string;
  name: string;
  email: string;
  memberCode?: string | null;
  phone?: string | null;
  country?: string | null;
  status: 'active' | 'suspended';
  memberStatus: 'community' | 'pending' | 'active';
  memberIntent?: 'LEARN_FIRST' | 'READY_TO_PARTICIPATE' | 'ALREADY_COMMITTED_OR_PAID' | null;
  participationAccessApproved?: boolean;
  participationAccessApprovedAt?: string | null;
  emailVerifiedAt: string | null;
  createdAt: string;
  walletId: string | null;
  roles: ('MEMBER' | 'ADMIN' | 'SUPER_ADMIN')[];
  activeOwnershipCount: number;
  totalInvestedMinorUnits: number;
  kycStatus: 'pending' | 'verified' | 'rejected';
  kycVerifiedAt: string | null;
  kycReviewNote: string | null;
  bvnVerifiedAt: string | null;
  ninVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  kycCompletedSteps: number;
  kycTotalSteps: 3;
  kycComplete: boolean;
  nextOfKin: Readonly<{
    fullName: string;
    relationship: string;
    phone: string;
    email: string | null;
    address: string | null;
  }> | null;
}>;

export type MembersPage = Readonly<{
  items: AdminMember[];
  pagination: Readonly<{ page: number; limit: number; totalItems: number; totalPages: number }>;
}>;

export function getMembers(input: {
  page: number;
  limit: number;
  search?: string;
  status?: 'all' | 'active' | 'pending' | 'suspended';
  kyc?: 'all' | 'complete' | 'incomplete';
  memberStatus?: 'all' | 'community' | 'pending' | 'active';
  range: AdminDateRange | 'all';
}): Promise<MembersPage> {
  return api<MembersPage>(`/v1/admin/users?${memberListQuery(input).toString()}`);
}

export function exportMembersCsv(input: {
  search?: string;
  status?: 'all' | 'active' | 'pending' | 'suspended';
  kyc?: 'all' | 'complete' | 'incomplete';
  memberStatus?: 'all' | 'community' | 'pending' | 'active';
  range: AdminDateRange | 'all';
}): Promise<void> {
  return downloadApiFile(
    `/v1/admin/users/export.csv?${memberListQuery(input).toString()}`,
    'playtives-members.csv',
  );
}

function memberListQuery(input: {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'all' | 'active' | 'pending' | 'suspended';
  kyc?: 'all' | 'complete' | 'incomplete';
  memberStatus?: 'all' | 'community' | 'pending' | 'active';
  range: AdminDateRange | 'all';
}): URLSearchParams {
  const query = new URLSearchParams();
  if (input.page != null) query.set('page', String(input.page));
  if (input.limit != null) query.set('limit', String(input.limit));
  if (input.search) query.set('search', input.search);
  if (input.status && input.status !== 'all') query.set('status', input.status);
  if (input.kyc && input.kyc !== 'all') query.set('kyc', input.kyc);
  if (input.memberStatus && input.memberStatus !== 'all')
    query.set('memberStatus', input.memberStatus);
  if (input.range === 'all') query.set('range', 'all');
  else
    new URLSearchParams(dateRangeSearchParams(input.range)).forEach((value, key) =>
      query.set(key, value),
    );
  return query;
}

export function getMember(userId: string): Promise<AdminMember> {
  return api<AdminMember>(`/v1/admin/users/${encodeURIComponent(userId)}`);
}

export function updateMemberStatus(
  userId: string,
  status: 'active' | 'suspended',
): Promise<AdminMember> {
  return api<AdminMember>(`/v1/admin/users/${encodeURIComponent(userId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function updateMembershipStatus(
  userId: string,
  input: { memberStatus: AdminMember['memberStatus']; reason: string },
): Promise<AdminMember> {
  return api<AdminMember>(`/v1/admin/users/${encodeURIComponent(userId)}/member-status`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export type ParticipationAccessRequest = Readonly<{
  _id: string;
  userId: Readonly<{
    _id: string;
    name: string;
    email: string;
    phone: string | null;
    memberCode: string | null;
    memberStatus: 'community' | 'pending' | 'active';
  }>;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  message: string;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}>;

export function getParticipationAccessRequests(
  status: 'ALL' | ParticipationAccessRequest['status'] = 'ALL',
): Promise<ParticipationAccessRequest[]> {
  const query = status === 'ALL' ? '' : `?status=${status}`;
  return api(`/v1/admin/users/participation-access/requests${query}`);
}

export function reviewParticipationAccessRequest(
  requestId: string,
  input: { decision: 'APPROVED' | 'REJECTED'; note?: string },
): Promise<ParticipationAccessRequest> {
  return api(`/v1/admin/users/participation-access/requests/${encodeURIComponent(requestId)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function updateMemberKyc(
  userId: string,
  status: 'pending' | 'verified' | 'rejected',
  note?: string,
): Promise<AdminMember> {
  return api<AdminMember>(`/v1/admin/users/${encodeURIComponent(userId)}/kyc`, {
    method: 'PATCH',
    body: JSON.stringify({ status, note }),
  });
}

export function getMemberWallet(userId: string): Promise<AdminWalletSummary> {
  return api<AdminWalletSummary>(`/v1/admin/users/${encodeURIComponent(userId)}/wallet`);
}

export function creditMemberBalance(
  userId: string,
  input: {
    amountMinorUnits: number;
    reference: string;
    reason: string;
    receipt: File;
    isFake?: boolean;
  },
): Promise<AdminWalletSummary> {
  const body = new FormData();
  body.set('amountMinorUnits', String(input.amountMinorUnits));
  body.set('reference', input.reference);
  body.set('reason', input.reason);
  body.set('isFake', String(Boolean(input.isFake)));
  body.set('receipt', input.receipt);
  return api<AdminWalletSummary>(`/v1/admin/users/${encodeURIComponent(userId)}/balance-credits`, {
    method: 'POST',
    body,
  });
}

export function debitMemberBalance(
  userId: string,
  input: { amountMinorUnits: number; reference: string; reason: string },
): Promise<AdminWalletSummary> {
  return api<AdminWalletSummary>(`/v1/admin/users/${encodeURIComponent(userId)}/balance-debits`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getMemberActivity(userId: string): Promise<ActivityLog[]> {
  return api<ActivityLog[]>(`/v1/admin/users/${encodeURIComponent(userId)}/activity-logs`);
}

export type MemberTransactionHistoryItem = Readonly<{
  id: string;
  category: 'DEPOSIT' | 'WITHDRAWAL' | 'OWNERSHIP' | 'PAYOUT' | 'WALLET' | 'ACCOUNT';
  action: string;
  title: string;
  description: string | null;
  status: string | null;
  amountMinorUnits: number | null;
  balanceBeforeMinorUnits: number | null;
  balanceAfterMinorUnits: number | null;
  reference: string | null;
  units: number | null;
  createdAt: string;
}>;

export function getMemberTransactionHistory(
  userId: string,
): Promise<MemberTransactionHistoryItem[]> {
  return api<MemberTransactionHistoryItem[]>(
    `/v1/admin/users/${encodeURIComponent(userId)}/transaction-history`,
  );
}

type RequestUser = Readonly<{ _id: string; name: string; email: string }>;

export type AdminDepositRequest = Readonly<{
  _id: string;
  userId: RequestUser;
  amountMinorUnits: number;
  receiptImageUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt: string | null;
}>;

export function getDepositRequests(range: AdminDateRange): Promise<AdminDepositRequest[]> {
  return api<AdminDepositRequest[]>(`/v1/admin/wallet/deposits?${dateRangeSearchParams(range)}`);
}

export type SettledPaystackDeposit = Readonly<{
  _id: string;
  userId: RequestUser;
  amountMinorUnits: number;
  currency: 'NGN';
  reference: string;
  channel: 'card' | 'bank_transfer';
  paidAt: string | null;
  creditedAt: string | null;
  createdAt: string;
}>;

export type AdminAddedDeposit = Readonly<{
  _id: string;
  isFake?: boolean;
  userId: RequestUser;
  creditedByUserId?: RequestUser | null;
  amountMinorUnits: number;
  currency: 'NGN';
  reference: string;
  legacyReference?: string | null;
  reason: string;
  receiptImageUrl?: string | null;
  proposedName?: string | null;
  source: 'ADMIN_OFFLINE' | 'LEGACY_ADMIN_EARNINGS_CREDIT';
  creditedAt: string | null;
  createdAt: string;
}>;

export function getSettledPaystackDeposits(
  range: AdminDateRange,
): Promise<SettledPaystackDeposit[]> {
  return api<SettledPaystackDeposit[]>(
    `/v1/admin/wallet/deposits/settled?${dateRangeSearchParams(range)}`,
  );
}

export function getAdminAddedDeposits(range: AdminDateRange): Promise<AdminAddedDeposit[]> {
  return api<AdminAddedDeposit[]>(
    `/v1/admin/wallet/deposits/admin-added?${dateRangeSearchParams(range)}`,
  );
}

export function reclassifyAdminCredit(
  creditId: string,
  input: { isInternal: boolean; reason: string },
): Promise<AdminAddedDeposit> {
  return api<AdminAddedDeposit>(
    `/v1/admin/wallet/deposits/admin-added/${encodeURIComponent(creditId)}/classification`,
    { method: 'PATCH', body: JSON.stringify(input) },
  );
}

export function reviewDepositRequest(
  requestId: string,
  status: 'approved' | 'rejected',
): Promise<AdminDepositRequest> {
  return api<AdminDepositRequest>(`/v1/admin/wallet/deposits/${encodeURIComponent(requestId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export type AdminWithdrawalRequest = Readonly<{
  _id: string;
  userId: RequestUser;
  amountMinorUnits: number;
  depositDebitMinorUnits: number;
  earningsDebitMinorUnits: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  status: 'pending' | 'processing' | 'completed' | 'rejected';
  createdAt: string;
  reviewedAt: string | null;
  paymentReference: string | null;
  reviewNote: string | null;
}>;

export function getWithdrawalRequests(range: AdminDateRange): Promise<AdminWithdrawalRequest[]> {
  return api<AdminWithdrawalRequest[]>(
    `/v1/admin/wallet/withdrawals?${dateRangeSearchParams(range)}`,
  );
}

export function reviewWithdrawalRequest(
  requestId: string,
  status: 'completed' | 'rejected',
  input: { paymentReference?: string; note?: string },
): Promise<AdminWithdrawalRequest> {
  return api<AdminWithdrawalRequest>(
    `/v1/admin/wallet/withdrawals/${encodeURIComponent(requestId)}`,
    { method: 'PATCH', body: JSON.stringify({ status, ...input }) },
  );
}

export function getAdminActivity(): Promise<ActivityLog[]> {
  return api<ActivityLog[]>('/v1/admin/activity-logs');
}

export type AdminOverview = Readonly<{
  fakeAdminAddedDepositsMinorUnits: number;
  fakeInvestedMinorUnits: number;
  fakeExpectedReturnMinorUnits: number;
  fakeManualOpportunityCapitalMinorUnits: number;
  depositsMinorUnits: number;
  approvedTransferDepositsMinorUnits: number;
  paystackDepositsMinorUnits: number;
  adminAddedDepositsMinorUnits: number;
  manualOpportunityCapitalMinorUnits: number;
  trackedCapitalInflowsMinorUnits: number;
  withdrawalsMinorUnits: number;
  users: number;
  investedMinorUnits: number;
  expectedReturnMinorUnits: number;
  uninvestedBalanceMinorUnits: number;
  growth: ReadonlyArray<
    Readonly<{
      month: string;
      label: string;
      investedMinorUnits: number;
      ownerships: number;
    }>
  >;
}>;

export type MemberCode = Readonly<{
  _id: string;
  code: string;
  sequence: number;
  status: 'AVAILABLE' | 'RESERVED' | 'ASSIGNED';
  userId: Readonly<{ _id: string; name: string; email: string }> | null;
  reservedForEmail: string | null;
  reservedUntil: string | null;
  assignedAt: string | null;
  createdAt: string;
}>;

export function getMemberCodes(input: {
  page: number;
  limit: number;
  search?: string;
  status?: string;
}): Promise<{
  items: MemberCode[];
  pagination: { page: number; limit: number; totalItems: number; totalPages: number };
}> {
  const query = new URLSearchParams({ page: String(input.page), limit: String(input.limit) });
  if (input.search) query.set('search', input.search);
  if (input.status && input.status !== 'ALL') query.set('status', input.status);
  return api(`/v1/admin/users/member-codes/list?${query}`);
}

export function generateMemberCodes(count: number): Promise<MemberCode[]> {
  return api('/v1/admin/users/member-codes/generate', {
    method: 'POST',
    body: JSON.stringify({ count }),
  });
}

export function getAdminOverview(range: AdminDateRange): Promise<AdminOverview> {
  return api<AdminOverview>(`/v1/admin/overview?${dateRangeSearchParams(range)}`, {
    cache: 'no-store',
  });
}

export type OverviewBreakdown = Readonly<{
  totalMinorUnits: number;
  totalItems: number;
  sources: ReadonlyArray<{ _id: string; amountMinorUnits: number; count: number }>;
  items: ReadonlyArray<{
    _id: string;
    source: string;
    amountMinorUnits: number;
    occurredAt: string;
    reference: string;
    memberName: string;
    memberEmail: string;
    opportunityTitle: string | null;
  }>;
  pagination: { page: number; limit: number; totalPages: number };
}>;

export function getOverviewBreakdown(metric: string, range: AdminDateRange, page = 1) {
  const query = new URLSearchParams(dateRangeSearchParams(range));
  query.set('metric', metric);
  query.set('page', String(page));
  return api<OverviewBreakdown>(`/v1/admin/overview/metric-breakdown?${query}`, {
    cache: 'no-store',
  });
}

export function exportOverviewBreakdown(metric: string, range: AdminDateRange) {
  if (metric === 'uninvested') {
    return exportUninvestedBalances();
  }
  const query = new URLSearchParams(dateRangeSearchParams(range));
  query.set('metric', metric);
  return downloadApiFile(
    `/v1/admin/overview/metric-breakdown/export.csv?${query}`,
    `overview-${metric}.csv`,
  );
}

export function exportUninvestedBalances(search = '') {
  const query = new URLSearchParams();
  if (search.trim()) query.set('search', search.trim());
  const suffix = query.size ? `?${query}` : '';
  return downloadApiFile(
    `/v1/admin/overview/uninvested-balances/export.csv${suffix}`,
    'uninvested-balances.csv',
  );
}

export type UninvestedMemberBalance = Readonly<{
  _id: string;
  name: string;
  email: string;
  memberCode: string | null;
  roles: string[];
  depositBalanceMinorUnits: number;
  earningsBalanceMinorUnits: number;
  uninvestedBalanceMinorUnits: number;
}>;

export function getUninvestedMemberBalances(input: {
  page: number;
  limit: number;
  search?: string;
}): Promise<{
  items: UninvestedMemberBalance[];
  totalBalanceMinorUnits: number;
  pagination: { page: number; limit: number; totalItems: number; totalPages: number };
}> {
  const query = new URLSearchParams({ page: String(input.page), limit: String(input.limit) });
  if (input.search?.trim()) query.set('search', input.search.trim());
  return api(`/v1/admin/overview/uninvested-balances?${query}`, { cache: 'no-store' });
}

export type AdminNameChangeRequest = Readonly<{
  id: string;
  user: Readonly<{ id: string; name: string; email: string }>;
  reason: string;
  proposedName?: string | null;
  identityDocumentType?: string | null;
  identityDocumentNumber?: string | null;
  identityDocumentUrl?: string | null;
  identityDocumentFileName?: string | null;
  identityVerificationStatus: 'NOT_CHECKED' | 'MATCHED' | 'MISMATCH' | 'FAILED';
  verifiedIdentity?: Readonly<{
    firstName: string;
    lastName: string;
    dateOfBirth: string | null;
  }> | null;
  proposedNameMatches: boolean;
  currentNameMatches: boolean;
  identityCheckedAt: string | null;
  status: 'PENDING' | 'LINK_SENT' | 'COMPLETED';
  createdAt: string;
  linkSentAt: string | null;
  completedAt: string | null;
}>;

export function getNameChangeRequests(range: AdminDateRange): Promise<AdminNameChangeRequest[]> {
  return api<AdminNameChangeRequest[]>(
    `/v1/admin/name-change-requests?${dateRangeSearchParams(range)}`,
    { cache: 'no-store' },
  );
}

export function sendNameChangeLink(requestId: string): Promise<AdminNameChangeRequest> {
  return api<AdminNameChangeRequest>(
    `/v1/admin/name-change-requests/${encodeURIComponent(requestId)}/send-link`,
    { method: 'POST' },
  );
}

export function verifyNameChangeIdentity(requestId: string): Promise<AdminNameChangeRequest> {
  return api<AdminNameChangeRequest>(
    `/v1/admin/name-change-requests/${encodeURIComponent(requestId)}/verify-identity`,
    { method: 'POST' },
  );
}
