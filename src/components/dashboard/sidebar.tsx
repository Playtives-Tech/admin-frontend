'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Layers3, LogOut, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/providers/auth-provider';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { canAccessNavItem, navGroups, navItems } from './nav-items';
import { cn } from '@/lib/utils';

function NavLink({
  href,
  label,
  icon: Icon,
  onNavigate,
  collapsed = false,
}: (typeof navItems)[number] & {
  onNavigate: () => void;
  collapsed?: boolean;
}): React.JSX.Element {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + '/');
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        'group flex min-h-9 items-center gap-3 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors',
        collapsed && 'justify-center px-0',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
        active
          ? 'font-semibold text-brand'
          : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
      )}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
    >
      <Icon className="size-[18px] shrink-0" strokeWidth={active ? 2.2 : 1.9} />
      {!collapsed && <span>{label}</span>}
    </Link>
  );
}

export function DashboardSidebar({
  mobileOpen,
  onMobileClose,
  desktopCollapsed,
  onDesktopToggle,
}: {
  mobileOpen: boolean;
  onMobileClose: () => void;
  desktopCollapsed: boolean;
  onDesktopToggle: () => void;
}): React.JSX.Element {
  const { user, logout } = useAuth();
  const isSuperAdmin = user?.roles.includes('SUPER_ADMIN') ?? false;
  const router = useRouter();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(navGroups.map((group) => [group.label, true])),
  );

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onMobileClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onMobileClose]);

  function handleLogout(): void {
    logout();
    router.replace('/login');
  }

  return (
    <>
      {mobileOpen ? (
        <button
          type="button"
          aria-label="Close admin menu"
          onClick={onMobileClose}
          className="fixed inset-0 z-30 bg-black/45 lg:hidden"
        />
      ) : null}
      <aside
        id="admin-sidebar"
        className={cn(
          'app-surface fixed inset-y-0 left-0 z-40 w-[min(18rem,85vw)] flex-col overflow-y-auto border-r px-3 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[4px_0_24px_rgba(15,23,42,0.025)] lg:z-20 lg:flex',
          desktopCollapsed ? 'lg:w-20 lg:px-2' : 'lg:w-72',
          mobileOpen ? 'flex' : 'hidden',
        )}
      >
        {/* Wordmark */}
        <div
          className={cn(
            'flex items-center justify-between gap-2 border-b px-2 pb-5',
            desktopCollapsed && 'lg:flex-col lg:items-center',
          )}
        >
          <Link
            href="/overview"
            onClick={onMobileClose}
            aria-label="Playtives overview"
            className={cn(
              'flex min-w-0 items-center gap-3 font-sans',
              desktopCollapsed && 'lg:flex-col',
            )}
          >
            <span
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#102c22] text-white shadow-sm"
              aria-hidden="true"
            >
              <Layers3 className="size-5" />
            </span>
            <span className={cn('min-w-0', desktopCollapsed && 'lg:hidden')}>
              <span className="block truncate text-sm font-semibold text-foreground">
                Playtives
              </span>
              <span className="block text-[11px] text-muted-foreground">Admin workspace</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={onMobileClose}
            aria-label="Close admin menu"
            className="grid size-9 place-items-center rounded-lg hover:bg-muted lg:hidden"
          >
            <X className="size-5" />
          </button>
          <button
            type="button"
            onClick={onDesktopToggle}
            aria-label={desktopCollapsed ? 'Expand admin sidebar' : 'Collapse admin sidebar'}
            aria-expanded={!desktopCollapsed}
            title={desktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:grid"
          >
            {desktopCollapsed ? (
              <PanelLeftOpen className="size-5" />
            ) : (
              <PanelLeftClose className="size-5" />
            )}
          </button>
        </div>

        {/* Section label */}
        <p
          className={cn(
            'px-3 pt-6 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground',
            desktopCollapsed && 'lg:hidden',
          )}
        >
          Management
        </p>

        {/* Nav */}
        <nav
          className={cn('mt-3 grid gap-4', desktopCollapsed && 'lg:hidden')}
          aria-label="Dashboard navigation"
        >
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
              <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.11em] text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
                {group.label}
                <ChevronDown className="size-4 transition-transform group-open/nav:rotate-180" />
              </summary>
              <div className="mt-2 grid gap-1">
                {group.items
                  .filter((item) => canAccessNavItem(item, user))
                  .map((item) => (
                    <NavLink key={item.href} {...item} onNavigate={onMobileClose} />
                  ))}
              </div>
            </details>
          ))}
        </nav>
        {desktopCollapsed && (
          <nav className="mt-7 hidden gap-3 lg:grid" aria-label="Compact dashboard navigation">
            {navGroups.map((group) => (
              <div className="grid gap-1 border-b pb-3 last:border-0" key={group.label}>
                {group.items
                  .filter((item) => canAccessNavItem(item, user))
                  .map((item) => (
                    <NavLink key={item.href} {...item} collapsed onNavigate={onMobileClose} />
                  ))}
              </div>
            ))}
          </nav>
        )}

        {/* Spacer */}
        <div className="min-h-6 flex-1" />

        {/* Bottom actions — theme toggle + email + sign out */}
        <div className="grid gap-2 border-t pt-4">
          {/* User info row */}
          <div className="flex items-center justify-between gap-2 px-1">
            <span
              className={cn(
                'grid size-9 shrink-0 place-items-center rounded-full bg-brand/10 text-xs font-semibold text-brand',
                desktopCollapsed && 'lg:hidden',
              )}
              aria-hidden="true"
            >
              {(user?.email ?? 'A').charAt(0).toUpperCase()}
            </span>
            <div className={cn('min-w-0', desktopCollapsed && 'lg:hidden')}>
              <p className="truncate text-xs font-medium">{user?.email ?? '—'}</p>
              <p className="text-[11px] text-muted-foreground">
                {isSuperAdmin ? 'Super administrator' : 'Administrator'}
              </p>
            </div>
            <ThemeToggle />
          </div>

          {/* Sign-out button — mirrors web's style exactly */}
          <button
            type="button"
            id="dashboard-logout"
            onClick={handleLogout}
            aria-label="Sign out"
            title={desktopCollapsed ? 'Sign out' : undefined}
            className={cn(
              'flex items-center gap-2 rounded-xl border bg-background px-3 py-2 text-xs font-medium text-muted-foreground',
              desktopCollapsed && 'lg:justify-center lg:px-2',
              'transition hover:border-brand/35 hover:bg-muted hover:text-foreground',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
            )}
          >
            <LogOut className="size-4" fill="currentColor" fillOpacity={0.2} />
            <span className={desktopCollapsed ? 'lg:hidden' : ''}>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
