'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/providers/auth-provider';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { canAccessNavItem, navGroups, navItems } from './nav-items';
import { cn } from '@/lib/utils';

function NavLink({ href, label, icon: Icon }: (typeof navItems)[number]): React.JSX.Element {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + '/');
  return (
    <Link
      href={href}
      className={cn(
        'group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
        active
          ? 'bg-brand text-brand-foreground shadow-sm'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
      aria-current={active ? 'page' : undefined}
    >
      <Icon className="size-5 shrink-0" strokeWidth={active ? 2.5 : 2} />
      <span>{label}</span>
    </Link>
  );
}

export function DashboardSidebar(): React.JSX.Element {
  const { user, logout } = useAuth();
  const isSuperAdmin = user?.roles.includes('SUPER_ADMIN') ?? false;
  const router = useRouter();
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(navGroups.map((group) => [group.label, true])),
  );

  useEffect(() => {
    const activeGroup = navGroups.find((group) =>
      group.items.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`)),
    );
    if (activeGroup) setOpenGroups((current) => ({ ...current, [activeGroup.label]: true }));
  }, [pathname]);

  function handleLogout(): void {
    logout();
    router.replace('/login');
  }

  return (
    <aside className="app-surface fixed inset-y-0 left-0 z-20 hidden w-72 flex-col overflow-y-auto border-r px-4 py-5 lg:flex">
      {/* Wordmark */}
      <Link
        href="/overview"
        className="flex items-center gap-2.5 px-2 font-sans text-lg font-semibold"
      >
        <span className="size-6 rounded-md bg-brand" aria-hidden="true" />
        Playtives
      </Link>

      {/* Section label */}
      <p className="px-2 pt-8 text-sm font-bold uppercase tracking-[0.14em] text-foreground">
        Management
      </p>

      {/* Nav */}
      <nav className="mt-2 grid gap-2" aria-label="Dashboard navigation">
        {navGroups.map((group) => (
          <details
            className="group/nav"
            key={group.label}
            open={Boolean(openGroups[group.label])}
            onToggle={(event) => {
              const open = event.currentTarget.open;
              setOpenGroups((current) =>
                current[group.label] === open ? current : { ...current, [group.label]: open },
              );
            }}
          >
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg px-2 py-1.5 text-[13px] font-semibold text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
              {group.label}
              <ChevronDown className="size-4 transition-transform group-open/nav:rotate-180" />
            </summary>
            <div className="mt-1 grid gap-0.5 pl-1">
              {group.items.filter((item) => canAccessNavItem(item, user)).map((item) => (
                <NavLink key={item.href} {...item} />
              ))}
            </div>
          </details>
        ))}
      </nav>

      {/* Spacer */}
      <div className="min-h-6 flex-1" />

      {/* Bottom actions — theme toggle + email + sign out */}
      <div className="grid gap-2 border-t pt-5">
        {/* User info row */}
        <div className="flex items-center justify-between px-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user?.email ?? '—'}</p>
            <p className="text-xs text-muted-foreground">{isSuperAdmin ? 'Super administrator' : 'Administrator'}</p>
          </div>
          <ThemeToggle />
        </div>

        {/* Sign-out button — mirrors web's style exactly */}
        <button
          type="button"
          id="dashboard-logout"
          onClick={handleLogout}
          className={cn(
            'flex items-center gap-2 rounded-lg border bg-background px-3.5 py-2 text-sm font-semibold text-foreground shadow-sm',
            'transition hover:border-brand/35 hover:bg-muted',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
          )}
        >
          <LogOut className="size-4" fill="currentColor" fillOpacity={0.2} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
