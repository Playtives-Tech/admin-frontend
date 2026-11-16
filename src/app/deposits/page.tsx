'use client';

import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import {
  MdCheckCircle,
  MdClose,
  MdImage,
  MdOpenInNew,
  MdPendingActions,
  MdPictureAsPdf,
} from 'react-icons/md';
import { DashboardShell } from '@/components/dashboard/shell';
import { useAuth } from '@/components/providers/auth-provider';
import { notify } from '@/lib/notify';
import {
  getDepositRequests,
  getAdminAddedDeposits,
  getSettledPaystackDeposits,
  reviewDepositRequest,
  reclassifyAdminCredit,
  type AdminDepositRequest,
  type AdminAddedDeposit,
  type SettledPaystackDeposit,
} from '@/lib/services/member-operations-service';
import { DateRangeFilter } from '@/components/ui/date-range-filter';
import { ActionPending } from '@/components/ui/action-pending';
import { defaultAdminDateRange, type AdminDateRange } from '@/lib/date-range';

const money = (value: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(value / 100);

export default function DepositsPage(): React.JSX.Element {
  const { user } = useAuth();
  const isSuperAdmin = user?.roles.includes('SUPER_ADMIN') ?? false;
  const [items, setItems] = useState<AdminDepositRequest[]>([]);
  const [settledPaystack, setSettledPaystack] = useState<SettledPaystackDeposit[]>([]);
  const [adminAdded, setAdminAdded] = useState<AdminAddedDeposit[]>([]);
  const [selected, setSelected] = useState<AdminDepositRequest | null>(null);
  const [reviewing, setReviewing] = useState<boolean>(false);
  const [reviewAction, setReviewAction] = useState<'approved' | 'rejected' | null>(null);
  const [receiptLoading, setReceiptLoading] = useState<boolean>(true);
  const [range, setRange] = useState<AdminDateRange>(defaultAdminDateRange);

  const load = useCallback(async () => {
    const [requests, settled, directCredits] = await Promise.all([
      getDepositRequests(range),
      getSettledPaystackDeposits(range),
      getAdminAddedDeposits(range),
    ]);
    setItems(requests);
    setSettledPaystack(settled);
    setAdminAdded(directCredits);
  }, [range]);
  useEffect(() => {
    if (range.preset !== 'custom' || (range.from && range.to))
      void load().catch(() => notify.error('Could not load deposit requests'));
  }, [load, range]);
  const review = async (status: 'approved' | 'rejected') => {
    if (!selected) return;
    setReviewing(true);
    setReviewAction(status);
    try {
      const updated = await reviewDepositRequest(selected._id, status);
      setItems((current) => current.map((item) => (item._id === updated._id ? updated : item)));
      setSelected(null);
      notify.success(
        status === 'approved' ? 'Deposit approved and wallet credited' : 'Deposit rejected',
      );
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not review deposit');
    } finally {
      setReviewing(false);
      setReviewAction(null);
    }
  };
  const changeCreditClassification = async (item: AdminAddedDeposit) => {
    const isInternal = !item.isFake;
    const reason = window.prompt(
      `Reason for marking this credit as ${isInternal ? 'Internal' : 'genuine'}? This changes reporting only; the wallet balance stays the same.`,
    )?.trim();
    if (reason === undefined) return;
    if (reason.length < 10) {
      notify.error('Enter a reason of at least 10 characters');
      return;
    }
    if (!window.confirm(`Confirm: mark ${money(item.amountMinorUnits)} as ${isInternal ? 'Internal' : 'genuine'}?`)) return;
    try {
      await reclassifyAdminCredit(item._id, { isInternal, reason });
      await load();
      notify.success('Credit classification updated');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not update credit classification');
    }
  };
  const pending = items.filter((item) => item.status === 'pending');
  return (
    <DashboardShell
      title="User deposits"
      description="Review transfer receipts and reconcile every settled wallet deposit source."
    >
      <div className="mx-auto max-w-6xl space-y-5">
        <DateRangeFilter value={range} onChange={setRange} />

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Requests" value={String(items.length)} />
          <Metric label="Awaiting review" value={String(pending.length)} />
          <Metric
            label="Paystack settled"
            value={money(settledPaystack.reduce((sum, item) => sum + item.amountMinorUnits, 0))}
          />
          <Metric
            label="Admin-added deposits"
            value={money(adminAdded.filter((item) => !item.isFake).reduce((sum, item) => sum + item.amountMinorUnits, 0))}
          />
          <Metric
            label="Internal admin credits"
            value={money(adminAdded.filter((item) => item.isFake).reduce((sum, item) => sum + item.amountMinorUnits, 0))}
          />
          <Metric
            label="Genuine settled deposits"
            value={money(
              settledPaystack.reduce((sum, item) => sum + item.amountMinorUnits, 0) +
                adminAdded.filter((item) => !item.isFake).reduce((sum, item) => sum + item.amountMinorUnits, 0) +
                items
                  .filter((item) => item.status === 'approved')
                  .reduce((sum, item) => sum + item.amountMinorUnits, 0),
            )}
          />
        </section>

        <section className="app-surface overflow-x-auto rounded-xl border">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold">Admin-added deposits</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Offline payments credited directly to member wallet deposit balances.
              </p>
            </div>
            <span className="rounded-full bg-blue-500/10 px-2.5 py-1 text-[10px] font-semibold text-blue-700">
              {adminAdded.length} settled
            </span>
          </div>
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b bg-muted/30 text-muted-foreground">
              <tr>
                {['Member', 'Amount', 'Payment context', 'Reference', 'Proof', 'Credited', 'Classification'].map(
                  (label) => (
                    <th key={label} className="px-4 py-3 font-medium">
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y">
              {adminAdded.map((item) => (
                <tr key={item._id} className="hover:bg-muted/20">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-foreground">{item.userId.name}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{item.userId.email}</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-emerald-700">
                    {money(item.amountMinorUnits)}
                    {item.isFake ? <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">Internal</span> : null}
                  </td>
                  <td className="max-w-56 px-4 py-3 text-muted-foreground">
                    <p className="line-clamp-2">{item.reason}</p>
                  </td>
                  <td
                    className="max-w-44 truncate px-4 py-3 font-mono text-[11px] text-muted-foreground"
                    title={item.legacyReference ?? item.reference}
                  >
                    {item.legacyReference ?? item.reference}
                  </td>
                  <td className="px-4 py-3">
                    {item.receiptImageUrl ? (
                      <a
                        href={item.receiptImageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline"
                      >
                        <MdOpenInNew className="size-4" /> View proof
                      </a>
                    ) : (
                      <span className="text-muted-foreground">Legacy record</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(item.creditedAt ?? item.createdAt).toLocaleString('en-NG')}
                  </td>
                  <td className="px-4 py-3">
                    {isSuperAdmin ? (
                      <button type="button" onClick={() => void changeCreditClassification(item)} className="font-semibold text-brand hover:underline">
                        Mark {item.isFake ? 'genuine' : 'Internal'}
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
              {adminAdded.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    No admin-added deposits in this period.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </section>

        <section className="app-surface overflow-x-auto rounded-xl border">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold">Settled Paystack deposits</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Automatically verified and already credited to member wallets.
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
              {settledPaystack.length} settled
            </span>
          </div>
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b bg-muted/30 text-muted-foreground">
              <tr>
                {['Member', 'Amount', 'Channel', 'Reference', 'Credited'].map((label) => (
                  <th key={label} className="px-4 py-3 font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {settledPaystack.map((item) => (
                <tr key={item._id} className="hover:bg-muted/20">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-foreground">{item.userId.name}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{item.userId.email}</p>
                  </td>
                  <td className="px-4 py-3 font-medium text-emerald-700">
                    {money(item.amountMinorUnits)}
                  </td>
                  <td className="px-4 py-3 capitalize text-muted-foreground">
                    {item.channel.replace('_', ' ')}
                  </td>
                  <td
                    className="max-w-44 truncate px-4 py-3 font-mono text-[11px] text-muted-foreground"
                    title={item.reference}
                  >
                    {item.reference}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(item.creditedAt ?? item.paidAt ?? item.createdAt).toLocaleString(
                      'en-NG',
                    )}
                  </td>
                </tr>
              ))}
              {settledPaystack.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                    No settled Paystack deposits in this period.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </section>

        <section className="app-surface overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b bg-muted/30 text-muted-foreground">
              <tr>
                {['Member', 'Amount', 'Submitted', 'Status', ''].map((label) => (
                  <th key={label} className="px-4 py-3 font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((item) => (
                <tr key={item._id} className="hover:bg-muted/20">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-foreground">{item.userId.name}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{item.userId.email}</p>
                  </td>
                  <td className="px-4 py-3 font-medium">{money(item.amountMinorUnits)}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(item.createdAt).toLocaleString('en-NG')}
                  </td>
                  <td className="px-4 py-3">
                    <Status status={item.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => {
                        setReceiptLoading(true);
                        setSelected(item);
                      }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-semibold hover:bg-muted"
                    >
                      <MdPendingActions className="size-4" />
                      Review
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                    No deposit requests yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </section>
      </div>
      {selected ? (
        <DepositReviewModal
          deposit={selected}
          receiptLoading={receiptLoading}
          setReceiptLoading={setReceiptLoading}
          reviewing={reviewing}
          reviewAction={reviewAction}
          close={() => setSelected(null)}
          review={review}
          canReview={isSuperAdmin}
        />
      ) : null}
    </DashboardShell>
  );
}

function DepositReviewModal({
  deposit,
  receiptLoading,
  setReceiptLoading,
  reviewing,
  reviewAction,
  close,
  review,
  canReview,
}: {
  deposit: AdminDepositRequest;
  receiptLoading: boolean;
  setReceiptLoading: (value: boolean) => void;
  reviewing: boolean;
  reviewAction: 'approved' | 'rejected' | null;
  close: () => void;
  review: (status: 'approved' | 'rejected') => Promise<void>;
  canReview: boolean;
}) {
  const isPending = deposit.status === 'pending';
  const isPdf = /\.pdf(?:$|[?#])/i.test(deposit.receiptImageUrl);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4 backdrop-blur-sm">
      <section className="app-surface flex h-[min(60vh,680px)] w-full max-w-3xl flex-col overflow-hidden rounded-xl border">
        <header className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold">Review deposit</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Confirm the receipt and amount before crediting.
            </p>
          </div>
          <button
            onClick={close}
            className="grid size-8 place-items-center rounded-lg hover:bg-muted"
          >
            <MdClose />
          </button>
        </header>
        <div className="grid flex-1 gap-5 overflow-y-auto p-5 lg:grid-cols-[1.15fr_.85fr]">
          <div className="relative min-h-52 overflow-hidden rounded-lg border bg-muted">
            <a
              href={deposit.receiptImageUrl}
              target="_blank"
              rel="noreferrer"
              className="absolute right-2 top-2 z-10 grid size-8 place-items-center rounded-md bg-background/90 text-foreground"
              title="Open receipt in a new tab"
            >
              <MdOpenInNew />
            </a>
            {isPdf ? (
              <a
                href={deposit.receiptImageUrl}
                target="_blank"
                rel="noreferrer"
                className="grid h-full min-h-52 place-items-center gap-2 p-6 text-center text-muted-foreground"
              >
                <MdPictureAsPdf className="size-10 text-red-500" />
                <span className="text-xs font-semibold text-foreground">PDF receipt</span>
                <span className="text-[11px]">Open the document to review it.</span>
              </a>
            ) : (
              <>
                {receiptLoading ? (
                  <div className="grid h-full min-h-52 place-items-center text-muted-foreground">
                    <MdImage className="size-6 animate-pulse" />
                  </div>
                ) : null}
                <Image
                  src={deposit.receiptImageUrl}
                  alt="Payment receipt"
                  unoptimized
                  width={1200}
                  height={1600}
                  onLoad={() => setReceiptLoading(false)}
                  onError={() => setReceiptLoading(false)}
                  className={`h-full min-h-52 w-full object-contain ${receiptLoading ? 'invisible' : ''}`}
                />
              </>
            )}
          </div>
          <div className="space-y-4">
            <Detail label="Member" value={deposit.userId.name} helper={deposit.userId.email} />
            <Detail label="Amount" value={money(deposit.amountMinorUnits)} />
            <Detail label="Submitted" value={new Date(deposit.createdAt).toLocaleString('en-NG')} />
            <Status status={deposit.status} />
          </div>
        </div>
        <footer className="flex justify-end gap-2 border-t px-5 py-4">
          <button
            disabled={reviewing}
            onClick={close}
            className="h-9 rounded-lg border px-3 text-xs font-semibold"
          >
            Close
          </button>
          {isPending && canReview ? (
            <>
              <button
                disabled={reviewing}
                onClick={() => void review('rejected')}
                className="h-9 rounded-lg border border-red-500/30 px-3 text-xs font-semibold text-red-600 disabled:opacity-50"
              >
                {reviewAction === 'rejected' ? <ActionPending label="Rejecting…" /> : 'Reject'}
              </button>
              <button
                disabled={reviewing}
                onClick={() => void review('approved')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-semibold text-brand-foreground disabled:opacity-50"
              >
                {reviewAction === 'approved' ? <ActionPending label="Approving…" /> : <><MdCheckCircle className="size-4" />Approve & credit</>}
              </button>
            </>
          ) : null}
        </footer>
      </section>
    </div>
  );
}

function Detail({ label, value, helper }: { label: string; value: string; helper?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
      {helper ? <p className="mt-0.5 text-xs text-muted-foreground">{helper}</p> : null}
    </div>
  );
}
function Status({ status }: { status: AdminDepositRequest['status'] }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${status === 'approved' ? 'bg-emerald-500/10 text-emerald-700' : status === 'rejected' ? 'bg-red-500/10 text-red-700' : 'bg-amber-500/10 text-amber-700'}`}
    >
      {status}
    </span>
  );
}
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <article className="app-surface rounded-xl border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 text-lg font-semibold">{value}</p>
    </article>
  );
}
