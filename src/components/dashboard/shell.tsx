'use client';

import { useEffect, useState, type ReactNode } from 'react';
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    try {
      setSidebarCollapsed(localStorage.getItem('admin-sidebar-collapsed') === 'true');
    } catch {
      // Navigation remains available when browser storage is disabled.
    }
  }, []);

  const toggleSidebar = (): void => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    try {
      localStorage.setItem('admin-sidebar-collapsed', String(next));
    } catch {
      // The current session can still collapse the sidebar.
    }
  };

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
        desktopCollapsed={sidebarCollapsed}
        onDesktopToggle={toggleSidebar}
      />

      <div className={sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-72'}>
        {/* Top header */}
        <header className="app-surface sticky top-0 z-10 border-b px-4 py-3 sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-[1600px] items-center gap-3">
            <button
              type="button"
              aria-label="Open admin menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="admin-sidebar"
              onClick={() => setMobileMenuOpen(true)}
              className="grid size-10 shrink-0 place-items-center rounded-xl border bg-background text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:hidden"
            >
              <Menu className="size-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-sans text-lg font-semibold tracking-tight">{title}</h1>
              {description && <p className="text-xs text-muted-foreground">{description}</p>}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="mx-auto w-full max-w-[1600px] px-4 py-7 sm:px-6 lg:px-8">
          {permitted ? children : <p role="alert">You do not have access to this section.</p>}
        </main>
      </div>
    </div>
  );
}
