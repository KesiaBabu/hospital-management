'use client';

import type { ReactNode } from 'react';
import { CalendarClock, CalendarPlus, Building2, LayoutDashboard, PlusCircle, Search, UserPlus } from 'lucide-react';
import AppShell, { type NavItem } from '@/components/AppShell';

const NAV: NavItem[] = [
  { href: '/reception', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/reception/register-patient', label: 'Register Patient', icon: UserPlus },
  { href: '/reception/book-appointment', label: 'Book Appointment', icon: CalendarPlus },
  { href: '/reception/search', label: 'Search Patients', icon: Search },
  { href: '/reception/departments', label: 'Departments', icon: Building2, exact: true },
  { href: '/reception/departments/new', label: 'Add Department', icon: PlusCircle },
  { href: '/reception/schedule', label: "Doctor's Schedule", icon: CalendarClock },
];

export default function Layout({ children }: { children: ReactNode }) {
  return <AppShell role="reception" nav={NAV}>{children}</AppShell>;
}
