import { ArrowRight, UsersRound } from 'lucide-react';
import { AnnualReport } from './types';

type Props = { year: number; members: AnnualReport['members']; onSelect: (month: string) => void };

export function MemberGrowth({ year, members, onSelect }: Props) {
  const max = Math.max(1, ...members.byMonth.map((entry) => entry.count));
  return (
    <section className="rounded-2xl border bg-background p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="rounded-lg bg-brand/10 p-2 text-brand">
            <UsersRound size={17} />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Members</h2>
            <p className="text-xs text-muted-foreground">Registrations in {year}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSelect('')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
        >
          View all members <ArrowRight size={14} />
        </button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-[auto_1fr]">
        <div className="flex gap-5 border-b pb-3 sm:flex-col sm:gap-3 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-5">
          <div>
            <p className="text-[11px] text-muted-foreground">New this year</p>
            <strong className="text-xl tabular-nums">
              {members.registeredInYear.toLocaleString()}
            </strong>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Total by year end</p>
            <strong className="text-xl tabular-nums">
              {members.registeredThroughYearEnd.toLocaleString()}
            </strong>
          </div>
        </div>
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
          {members.byMonth.map((entry) => {
            const name = new Date(year, Number(entry.month) - 1, 1).toLocaleString('en-NG', {
              month: 'short',
            });
            return (
              <button
                key={entry.month}
                type="button"
                onClick={() => onSelect(entry.month)}
                aria-label={`${name}: ${entry.count} registrations. View members`}
                className="group rounded-lg p-1.5 text-center hover:bg-brand/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <div className="flex h-12 items-end justify-center">
                  <span
                    className="w-5 rounded-t bg-brand/70 transition-colors group-hover:bg-brand"
                    style={{
                      height: `${Math.max(entry.count ? 12 : 3, (entry.count / max) * 100)}%`,
                    }}
                  />
                </div>
                <div className="mt-1 text-[10px] text-muted-foreground">{name}</div>
                <div className="text-xs font-semibold tabular-nums">{entry.count}</div>
              </button>
            );
          })}
        </div>
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">{members.definition}</p>
    </section>
  );
}
