import {
  PieChart,
  UsersRound,
  FilePenLine,
  Banknote,
  ArrowDownCircle,
  ArrowUpCircle,
  ChartNoAxesCombined,
  BadgeCheck,
  BookOpen,
  ClipboardList,
  TicketCheck,
  UserCheck,
  Layers3,
  BellRing,
  ShieldCheck,
  SlidersHorizontal,
  FileBarChart2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  mobileLabel?: string;
  icon: LucideIcon;
  superAdminOnly?: boolean;
}

export const navItems: NavItem[] = [
  { href: '/overview', label: 'Overview', icon: PieChart },
  {
    href: '/product-analytics',
    label: 'Product Analytics',
    icon: ChartNoAxesCombined,
    superAdminOnly: true,
  },
  {
    href: '/revenue',
    label: 'Revenue & Profitability',
    mobileLabel: 'Revenue',
    icon: ChartNoAxesCombined,
    superAdminOnly: true,
  },
  {
    href: '/annual-reports',
    label: 'Annual Reports',
    icon: FileBarChart2,
    superAdminOnly: true,
  },
  { href: '/members', label: 'Members', icon: UsersRound },
  { href: '/administrators', label: 'Administrators', icon: ShieldCheck, superAdminOnly: true },
  {
    href: '/wealth-plan-settings',
    label: 'Wealth Plan Settings',
    icon: SlidersHorizontal,
    superAdminOnly: true,
  },
  { href: '/participation-requests', label: 'Participation Requests', icon: UserCheck },
  { href: '/member-codes', label: 'Member Codes', icon: TicketCheck },
  // KYC review navigation is temporarily paused.
  // { href: '/kyc', label: 'KYC Reviews', icon: ShieldCheck },
  { href: '/opportunities', label: 'Opportunity Editor', icon: FilePenLine },
  { href: '/wealth-collectives', label: 'Wealth Collectives', icon: Layers3 },
  { href: '/interest-registrations', label: 'Interest Registrations', icon: ClipboardList },
  { href: '/blog', label: 'Blog Center', icon: BookOpen },
  { href: '/payouts', label: 'User Payouts', icon: Banknote },
  { href: '/acquisitions', label: 'User Ownerships', icon: ChartNoAxesCombined },
  // Legacy ownership navigation is paused; member assignment is the supported workflow.
  // { href: '/legacy', label: 'Legacy Ownerships', icon: Archive },
  { href: '/deposits', label: 'Deposit Requests', icon: ArrowDownCircle },
  { href: '/withdrawals', label: 'Withdrawal Requests', icon: ArrowUpCircle },
  { href: '/name-change-requests', label: 'Name Change Requests', icon: BadgeCheck },
  { href: '/notifications', label: 'Notifications', icon: BellRing },
  // { href: '/activity', label: 'Wallet Activity', icon: ScrollText },
];

export function canAccessNavItem(
  item: NavItem,
  user: { roles: string[]; adminSections: string[] | null } | null,
): boolean {
  if (!user) return false;
  if (user.roles.includes('SUPER_ADMIN')) return true;
  if (item.superAdminOnly) return false;
  return user.adminSections === null || user.adminSections.includes(item.href.slice(1));
}

export const navGroups: ReadonlyArray<{ label: string; items: NavItem[] }> = [
  {
    label: 'Member management',
    items: navItems.filter((item) =>
      [
        '/overview',
        '/product-analytics',
        '/revenue',
        '/annual-reports',
        '/members',
        '/administrators',
        '/wealth-plan-settings',
        '/participation-requests',
        '/member-codes',
      ].includes(item.href),
    ),
  },
  {
    label: 'Collectives & opportunities',
    items: navItems.filter((item) =>
      [
        '/opportunities',
        '/wealth-collectives',
        '/interest-registrations',
        '/acquisitions',
      ].includes(item.href),
    ),
  },
  {
    label: 'Payments',
    items: navItems.filter((item) => ['/payouts', '/deposits', '/withdrawals'].includes(item.href)),
  },
  {
    label: 'Content & profile',
    items: navItems.filter((item) =>
      ['/blog', '/name-change-requests', '/notifications'].includes(item.href),
    ),
  },
];
