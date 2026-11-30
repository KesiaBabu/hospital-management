'use client';

import type { ReactNode } from 'react';
import { ClipboardList, Clock, FilePlus2, Home, KeyRound, Package, PackagePlus, Search } from 'lucide-react';
import AppShell, { type NavItem } from '@/components/AppShell';

const NAV: NavItem[] = [
  { href: '/pharmacy', label: 'Home', icon: Home, exact: true },
  { href: '/pharmacy/prescriptions/recent', label: 'Recent Prescriptions', icon: Clock },
  { href: '/pharmacy/prescriptions', label: 'All Prescriptions', icon: ClipboardList, exact: true },
  { href: '/pharmacy/stock', label: 'Stock List', icon: Package, exact: true },
  { href: '/pharmacy/stock/new', label: 'Add New Medicine', icon: PackagePlus },
  { href: '/pharmacy/billing/new', label: 'Generate Bill', icon: FilePlus2 },
  { href: '/pharmacy/search', label: 'Search Patient', icon: Search },
  { href: '/pharmacy/change-password', label: 'Change Password', icon: KeyRound },
];

export default function Layout({ children }: { children: ReactNode }) {
  return <AppShell role="pharmacy" nav={NAV}>{children}</AppShell>;
}
