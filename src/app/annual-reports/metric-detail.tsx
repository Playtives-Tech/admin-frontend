'use client';

import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { api, downloadApiFile } from '@/lib/api';
import { notify } from '@/lib/notify';
import { AnnualMetric, AnnualRows, money } from './types';

type Props = {
  year: number;
  metric: AnnualMetric;
  onClose: () => void;
};
type Group = { id: string; label: string; count: number; amountMinorUnits: number };

export function MetricDetail({ year, metric, onClose }: Props) {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<AnnualRows | null>(null);
  const [loading, setLoading] = useState(true);
  const [memberId, setMemberId] = useState('');
  const [opportunityId, setOpportunityId] = useState('');
  const [month, setMonth] = useState('');
  const [view, setView] = useState<'records' | 'member' | 'opportunity'>('records');
  const [groups, setGroups] = useState<Group[]>([]);
  const query = new URLSearchParams({ page: String(page) });
  if (memberId) query.set('memberId', memberId);
  if (opportunityId) query.set('opportunityId', opportunityId);
  if (month) query.set('month', month);
  const endpoint = `/v1/admin/annual-reports/${year}/sources/${metric.key}`;
  const search = query.toString();

  useEffect(() => {
    let active = true;
    api<AnnualRows>(`${endpoint}?${search}`)
      .then((data) => {
        if (active) setRows(data);
      })
      .catch((error) =>
        notify.error(error instanceof Error ? error.message : 'Could not load rows'),
      )
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [endpoint, search]);

  useEffect(() => {
    if (view === 'records') return;
    let active = true;
    api<Group[]>(`${endpoint}/groups?by=${view}${month ? `&month=${month}` : ''}`)
      .then((data) => {
        if (active) setGroups(data);
      })
      .catch((error) =>
        notify.error(error instanceof Error ? error.message : 'Could not load groups'),
      );
    return () => {
      active = false;
    };
  }, [endpoint, view, month]);

  const filter = (kind: 'member' | 'opportunity', id: string) => {
    setPage(1);
    setLoading(true);
    if (kind === 'member') setMemberId(id);
    else setOpportunityId(id);
    setView('records');
  };

  const exportCsv = async () => {
    try {
      const filters = new URLSearchParams();
      if (memberId) filters.set('memberId', memberId);
      if (opportunityId) filters.set('opportunityId', opportunityId);
      if (month) filters.set('month', month);
      await downloadApiFile(
        `${endpoint}/export.csv?${filters}`,
        `annual-${year}-${metric.key}.csv`,
      );
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not export CSV');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`${metric.label} breakdown`}
    >
      <div className="flex max-h-[86vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3.5 sm:px-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-brand">
              {year} · Breakdown
            </p>
            <h2 className="mt-0.5 text-base font-semibold">{metric.label}</h2>
            <p className="mt-0.5 break-all text-xs text-muted-foreground">
              {rows
                ? `${rows.total.toLocaleString()} records · ${money(rows.amountMinorUnits)}`
                : 'Loading records…'}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold hover:bg-muted"
            >
              <Download size={14} /> Export CSV
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close breakdown"
              className="rounded-lg border p-1.5 hover:bg-muted"
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 border-b bg-muted/20 px-4 py-2.5 text-xs sm:px-5">
          <select
            aria-label="Filter by month"
            value={month}
            onChange={(event) => {
              setMonth(event.target.value);
              setPage(1);
              setLoading(true);
            }}
            className="min-w-32 rounded-lg border bg-background px-2.5 py-1.5 text-xs"
          >
            <option value="">All months</option>
            {Array.from({ length: 12 }, (_, index) => {
              const value = String(index + 1).padStart(2, '0');
              return (
                <option key={value} value={value}>
                  {new Date(2026, index, 1).toLocaleString('en-NG', { month: 'long' })}
                </option>
              );
            })}
          </select>
          {(
            [
              'records',
              ...(metric.groupableByMember ? ['member'] : []),
              ...(metric.groupableByOpportunity ? ['opportunity'] : []),
            ] as Array<'records' | 'member' | 'opportunity'>
          ).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setView(item)}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 font-medium ${view === item ? 'bg-brand text-white' : 'text-muted-foreground hover:bg-muted'}`}
            >
              {item === 'records'
                ? 'All records'
                : item === 'member'
                  ? 'By member'
                  : 'By opportunity'}
            </button>
          ))}
        </div>
        {(memberId || opportunityId) && (
          <div className="flex flex-wrap items-center gap-2 border-b px-5 py-2 text-xs">
            <span>Filtered source rows</span>
            <button
              type="button"
              className="font-semibold text-brand underline"
              onClick={() => {
                setMemberId('');
                setOpportunityId('');
                setPage(1);
                setLoading(true);
              }}
            >
              Clear filters
            </button>
          </div>
        )}
        {view === 'records' ? (
          <div className="overflow-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="sticky top-0 bg-muted/90 text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Date (Lagos)</th>
                  <th className="px-3 py-2.5">Member</th>
                  <th className="px-3 py-2.5">Opportunity</th>
                  <th className="px-3 py-2.5">Reference</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows?.items.map((row) => (
                  <tr key={row.id} className="border-t align-top hover:bg-muted/20">
                    <td className="whitespace-nowrap px-4 py-2.5">
                      {new Date(row.date).toLocaleString('en-NG', {
                        timeZone: 'Africa/Lagos',
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="px-3 py-2.5">
                      {row.memberId ? (
                        <button
                          type="button"
                          onClick={() => filter('member', row.memberId)}
                          className="text-left font-medium text-brand hover:underline"
                        >
                          {row.memberName}
                        </button>
                      ) : (
                        <span>{row.memberName}</span>
                      )}
                      <div className="text-[11px] text-muted-foreground">{row.memberEmail}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      {row.opportunityId && row.opportunityId !== 'null' ? (
                        <button
                          type="button"
                          onClick={() => filter('opportunity', row.opportunityId)}
                          className="text-left text-brand hover:underline"
                        >
                          {row.opportunityTitle || row.opportunityId}
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td
                      className="px-3 py-2.5 text-muted-foreground"
                      title={row.reference || row.id}
                    >
                      {(row.reference || row.id).length > 18
                        ? `${(row.reference || row.id).slice(0, 9)}…${(row.reference || row.id).slice(-5)}`
                        : row.reference || row.id}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums">
                      {money(row.amountMinorUnits)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!loading && rows?.items.length === 0 && (
              <p className="p-8 text-center text-sm text-muted-foreground">
                No records in this selection.
              </p>
            )}
            {loading && (
              <p className="p-8 text-center text-sm text-muted-foreground">
                Loading source records…
              </p>
            )}
          </div>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-muted/90 text-muted-foreground">
                <tr>
                  <th className="px-5 py-3">{view === 'member' ? 'Member' : 'Opportunity'}</th>
                  <th className="px-3 py-3 text-right">Records</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((group) => (
                  <tr key={group.id} className="border-t">
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => filter(view, group.id)}
                        className="font-medium text-brand hover:underline"
                      >
                        {group.label}
                      </button>
                    </td>
                    <td className="px-3 py-3 text-right">{group.count.toLocaleString()}</td>
                    <td className="px-5 py-3 text-right font-semibold">
                      {money(group.amountMinorUnits)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {groups.length === 0 && (
              <p className="p-8 text-center text-sm text-muted-foreground">
                No groups for this figure.
              </p>
            )}
          </div>
        )}
        {view === 'records' && (
          <div className="flex items-center justify-between border-t p-4 text-sm">
            <span>
              Page {page} of {Math.max(1, Math.ceil((rows?.total ?? 0) / (rows?.limit ?? 25)))}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => {
                  setPage(page - 1);
                  setLoading(true);
                }}
                className="rounded-lg border px-3 py-1.5 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!rows || page * rows.limit >= rows.total}
                onClick={() => {
                  setPage(page + 1);
                  setLoading(true);
                }}
                className="rounded-lg border px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
