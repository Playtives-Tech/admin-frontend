import { DashboardShell } from '@/components/dashboard/shell';

export default function Loading(): React.JSX.Element {
  return (
    <DashboardShell title="Loading section">
      <div role="status" aria-label="Loading section" className="space-y-5">
        <div className="h-7 w-44 animate-pulse rounded-lg bg-muted" />
        <div className="h-24 w-full animate-pulse rounded-2xl bg-muted" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="h-36 animate-pulse rounded-2xl bg-muted" />
          <div className="h-36 animate-pulse rounded-2xl bg-muted" />
          <div className="h-36 animate-pulse rounded-2xl bg-muted" />
        </div>
      </div>
    </DashboardShell>
  );
}
