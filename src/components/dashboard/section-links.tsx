import type { LucideIcon } from 'lucide-react';

export function SectionLinks({
  items,
}: {
  items: ReadonlyArray<{ id: string; label: string; icon: LucideIcon }>;
}): React.JSX.Element {
  return (
    <nav
      aria-label="Page sections"
      className="flex gap-1 overflow-x-auto rounded-2xl border bg-card p-1.5"
    >
      {items.map(({ id, label, icon: Icon }) => (
        <a
          key={id}
          href={`#${id}`}
          className="flex min-h-9 shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-brand/5 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Icon className="size-4" strokeWidth={1.8} />
          {label}
        </a>
      ))}
    </nav>
  );
}
