'use client';

import type { ReactNode } from 'react';
import { ArrowRightLeft, Bell, CalendarDays, Home, KeyRound, Search, Users } from 'lucide-react';
import AppShell, { type NavItem } from '@/components/AppShell';

const NAV: NavItem[] = [
  { href: '/doctor', label: 'Home', icon: Home, exact: true },
  { href: '/doctor/notifications', label: 'Notifications', icon: Bell, badge: true },
  { href: '/doctor/appointments', label: 'Appointment List', icon: CalendarDays },
  { href: '/doctor/search', label: 'Search Patient', icon: Search },
  { href: '/doctor/reassign', label: 'Reassign Patient', icon: ArrowRightLeft },
  { href: '/doctor/reassigned', label: 'Reassigned Patients', icon: Users },
  { href: '/doctor/change-password', label: 'Change Password', icon: KeyRound },
];

export default function Layout({ children }: { children: ReactNode }) {
  return <AppShell role="doctor" nav={NAV}>{children}</AppShell>;
}
