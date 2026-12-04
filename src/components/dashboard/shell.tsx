'use client';

import { useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { useRequireAuth } from '@/hooks/use-require-auth';
import { useAuth } from '@/components/providers/auth-provider';
import { DashboardSidebar } from './sidebar';
import { canAccessNavItem, navItems } from './nav-items';

interface DashboardShellProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function DashboardShell({
  title,
  description,
  children,
}: DashboardShellProps): React.JSX.Element | null {
  const { ready } = useRequireAuth();
  const { user } = useAuth();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-4 border-border border-t-brand" />
      </div>
    );
  }

  const currentItem = navItems.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  const permitted = currentItem
    ? canAccessNavItem(currentItem, user)
    : (user?.roles.includes('SUPER_ADMIN') ?? false);

  return (
    <div className="app-background min-h-dvh">
      <DashboardSidebar
        mobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
      />

      <div className="lg:ml-72">
        {/* Top header */}
        <header className="app-surface sticky top-0 z-10 flex min-h-16 items-center gap-3 border-b px-4 py-2 backdrop-blur sm:px-5 lg:px-10">
          <button
            type="button"
            aria-label="Open admin menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="admin-sidebar"
            onClick={() => setMobileMenuOpen(true)}
            className="grid size-10 shrink-0 place-items-center rounded-lg border bg-background text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:hidden"
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-sans text-base font-semibold">{title}</h1>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
          </div>
        </header>

        {/* Page content */}
        <main className="px-4 py-8 sm:px-5 lg:px-10">
          {permitted ? children : <p role="alert">You do not have access to this section.</p>}
        </main>
      </div>
    </div>
  );
}
