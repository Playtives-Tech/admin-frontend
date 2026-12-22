'use client';

import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { api, downloadApiFile } from '@/lib/api';
import { notify } from '@/lib/notify';

type Member = {
  id: string;
  name: string;
  email: string;
  memberCode: string;
  memberStatus: string;
  registeredAt: string;
};
type Result = { total: number; page: number; limit: number; items: Member[] };

export function MemberBreakdown({
  year,
  month,
  onClose,
}: {
  year: number;
  month: string;
  onClose: () => void;
}) {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(true);
  const query = new URLSearchParams({ page: String(page) });
  if (month) query.set('month', month);
  const search = query.toString();
  const monthLabel = month
    ? new Date(year, Number(month) - 1, 1).toLocaleString('en-NG', { month: 'long' })
    : 'Full year';

  useEffect(() => {
    let active = true;
    api<Result>(`/v1/admin/annual-reports/${year}/members?${search}`)
      .then((value) => {
        if (active) setResult(value);
      })
      .catch((error) =>
        notify.error(error instanceof Error ? error.message : 'Could not load members'),
      )
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [year, search]);

  const exportCsv = async () => {
    try {
      await downloadApiFile(
        `/v1/admin/annual-reports/${year}/members/export.csv${month ? `?month=${month}` : ''}`,
        `annual-${year}-members.csv`,
      );
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not export members');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Member registrations"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b p-4 sm:p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-brand">
              Members · {year}
            </p>
            <h2 className="mt-1 text-lg font-semibold">{monthLabel} registrations</h2>
            <p className="text-xs text-muted-foreground">
              {result?.total.toLocaleString() ?? '…'} members
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
            >
              <Download size={14} /> Export CSV
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg border p-1.5 hover:bg-muted"
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="sticky top-0 bg-muted/90 text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Registered (Lagos)</th>
                <th className="px-3 py-2.5">Member</th>
                <th className="px-3 py-2.5">Code</th>
                <th className="px-4 py-2.5">Current status</th>
              </tr>
            </thead>
            <tbody>
              {result?.items.map((member) => (
                <tr key={member.id} className="border-t">
                  <td className="whitespace-nowrap px-4 py-2.5">
                    {new Date(member.registeredAt).toLocaleString('en-NG', {
                      timeZone: 'Africa/Lagos',
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium">{member.name}</div>
                    <div className="text-[11px] text-muted-foreground">{member.email}</div>
                  </td>
                  <td className="px-3 py-2.5 text-muted-foreground">{member.memberCode || '—'}</td>
                  <td className="px-4 py-2.5">{member.memberStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && result?.items.length === 0 && (
            <p className="p-7 text-center text-xs text-muted-foreground">
              No registrations in this period.
            </p>
          )}
          {loading && (
            <p className="p-7 text-center text-xs text-muted-foreground">Loading members…</p>
          )}
        </div>
        <div className="flex items-center justify-between border-t p-3 text-xs">
          <span>
            Page {page} of {Math.max(1, Math.ceil((result?.total ?? 0) / (result?.limit ?? 25)))}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => {
                setPage(page - 1);
                setLoading(true);
              }}
              className="rounded-lg border px-2.5 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={!result || page * result.limit >= result.total}
              onClick={() => {
                setPage(page + 1);
                setLoading(true);
              }}
              className="rounded-lg border px-2.5 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
