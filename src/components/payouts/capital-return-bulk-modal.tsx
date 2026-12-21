'use client';

import { useEffect, useState } from 'react';
import { MdClose } from 'react-icons/md';
import { notify } from '@/lib/notify';
import {
  payoutService,
  type CapitalReturnBulkResult,
  type CapitalReturnPreview,
} from '@/lib/services/payout-service';

const money = (value: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(value / 100);

export function CapitalReturnBulkModal({
  opportunityId,
  onClose,
  onCompleted,
}: {
  opportunityId: string;
  onClose: () => void;
  onCompleted: () => void;
}): React.JSX.Element {
  const [preview, setPreview] = useState<CapitalReturnPreview | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CapitalReturnBulkResult | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void payoutService
      .previewCapitalReturns(opportunityId)
      .then((data) => {
        if (!active) return;
        setPreview(data);
        setSelected(
          data.items
            .filter((item) => item.eligible && item.status === 'PENDING')
            .map((item) => item.payoutId),
        );
      })
      .catch((cause) => {
        if (active)
          setError(cause instanceof Error ? cause.message : 'Could not load capital returns');
      });
    return () => {
      active = false;
    };
  }, [opportunityId]);

  const eligible = preview?.items.filter((item) => item.eligible) ?? [];
  const selectedItems = eligible.filter((item) => selected.includes(item.payoutId));
  const selectedTotal = selectedItems.reduce((sum, item) => sum + item.amountMinorUnits, 0);
  const submit = async () => {
    if (!preview || selectedItems.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const response = await payoutService.approveCapitalReturns(
        opportunityId,
        selectedItems.map((item) => ({ payoutId: item.payoutId, revision: item.revision })),
      );
      setResult(response);
      onCompleted();
      if (response.failedCount)
        notify.error(
          `${response.failedCount} capital return${response.failedCount === 1 ? '' : 's'} could not be credited. Review the result below.`,
        );
      else
        notify.success(
          `${response.approvedCount} capital return${response.approvedCount === 1 ? '' : 's'} credited`,
        );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not credit selected capital returns',
      );
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Review capital returns"
    >
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-background shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand">Capital returns</p>
            <h2 className="mt-1 text-xl font-semibold">Review members and amounts</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {preview?.opportunity.title ?? 'Loading opportunity…'} · all pending returns,
              including outside the current date filter
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="rounded-lg border p-2 disabled:opacity-50"
          >
            <MdClose />
          </button>
        </header>
        <div className="min-h-0 overflow-auto p-5">
          {error ? (
            <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          ) : null}
          {!preview && !error ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              Loading capital returns…
            </p>
          ) : null}
          {preview && !result ? (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  {selectedItems.length} of {eligible.length} eligible selected ·{' '}
                  {money(selectedTotal)} to credit
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={confirming}
                    onClick={() => setSelected(eligible.map((item) => item.payoutId))}
                    className="rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    disabled={confirming}
                    onClick={() => setSelected([])}
                    className="rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                  >
                    Deselect all
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto rounded-xl border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/40 text-muted-foreground">
                    <tr>
                      {[
                        'Select',
                        'Member',
                        'Units',
                        'Original capital',
                      'Calculated capital',
                        'Amount to credit',
                        'Status',
                      ].map((label) => (
                        <th key={label} className="whitespace-nowrap px-3 py-3 font-semibold">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {preview.items.map((item) => (
                      <tr key={item.payoutId} className={!item.eligible ? 'opacity-50' : ''}>
                        <td className="px-3 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${item.user?.name ?? 'member'}`}
                            checked={selected.includes(item.payoutId)}
                            disabled={!item.eligible || confirming}
                            onChange={(event) =>
                              setSelected((current) =>
                                event.target.checked
                                  ? [...current, item.payoutId]
                                  : current.filter((id) => id !== item.payoutId),
                              )
                            }
                          />
                        </td>
                        <td className="min-w-48 px-3 py-3">
                          <span className="font-semibold">
                            {item.user?.name ?? 'Unknown member'}
                          </span>
                          <br />
                          <span className="text-muted-foreground">
                            {item.user?.email ?? item.reason}
                          </span>
                        </td>
                        <td className="px-3 py-3">{item.units}</td>
                        <td className="whitespace-nowrap px-3 py-3 tabular-nums">
                          {money(item.principalMinorUnits)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 tabular-nums">
                          {money(item.calculatedMinorUnits)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 font-semibold tabular-nums">
                          {money(item.amountMinorUnits)}
                          {item.amountMinorUnits !== item.calculatedMinorUnits ? (
                            <span className="ml-1 text-amber-700">Override</span>
                          ) : null}
                        </td>
                        <td className="px-3 py-3">
                          {item.status === 'PENDING'
                            ? 'Needs approval'
                            : item.status === 'PROCESSING'
                              ? 'Processing'
                              : item.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {preview.items.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No pending capital returns for this opportunity.
                </p>
              ) : null}
            </>
          ) : null}
          {result ? (
            <div className="space-y-3 text-sm">
              <p className="font-semibold">
                {result.approvedCount} credited · {money(result.approvedMinorUnits)} ·{' '}
                {result.failedCount} failed
              </p>
              {result.results.map((item) => {
                const member = preview?.items.find((row) => row.payoutId === item.payoutId);
                return (
                  <p key={item.payoutId} className="rounded-lg border p-3">
                    {member?.user?.name ?? item.payoutId}:{' '}
                    {item.status === 'APPROVED'
                      ? `Credited ${money(item.amountMinorUnits)}`
                      : (item.message ?? 'Credit failed')}
                  </p>
                );
              })}
            </div>
          ) : null}
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t p-5">
          {confirming && !result ? (
            <p className="text-sm font-semibold">
              Confirm wallet credits for {selectedItems.length} members totalling{' '}
              {money(selectedTotal)}. This cannot be undone here.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Only selected members will be credited. You can still review and credit members
              individually.
            </p>
          )}
          {result ? (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground"
            >
              Done
            </button>
          ) : confirming ? (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirming(false)}
                className="rounded-xl border px-4 py-2.5 text-sm font-semibold"
              >
                Back
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void submit()}
                className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground disabled:opacity-50"
              >
                {busy ? 'Crediting…' : 'Confirm and credit'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!selectedItems.length}
              onClick={() => setConfirming(true)}
              className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground disabled:opacity-50"
            >
              Review {selectedItems.length} selected
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
