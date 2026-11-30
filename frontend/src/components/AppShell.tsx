'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Bell, HeartPulse, LogOut, Menu, X, type LucideIcon } from 'lucide-react';
import { ROLE_HOME, useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';
import { cn } from '@/lib/format';
import type { Role } from '@/lib/types';
import { PageLoader } from './ui';

export interface NavItem { href: string; label: string; icon: LucideIcon; exact?: boolean; badge?: boolean }

const ROLE_LABEL: Record<Role, string> = { reception: 'Reception', doctor: 'Doctor', pharmacy: 'Pharmacy' };

export default function AppShell({ role, nav, children }: { role: Role; nav: NavItem[]; children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const leaving = useRef(false); // set while logging out so the guard below doesn't redirect to /login

  // Same idea as @login_required plus the role-specific base templates of the original site.
  useEffect(() => {
    if (loading || leaving.current) return;
    if (!user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (user.role !== role) router.replace(ROLE_HOME[user.role]);
  }, [loading, user, role, router, pathname]);

  useEffect(() => setOpen(false), [pathname]);

  if (loading || !user || user.role !== role) {
    return <div className="min-h-screen"><PageLoader label="Loading your workspace…" /></div>;
  }

  const count = user.new_appointments_count ?? 0;
  const isActive = (n: NavItem) => (n.exact ? pathname === n.href : pathname === n.href || pathname.startsWith(n.href + '/'));
  // Only the most specific matching item is highlighted
  const best = nav.filter(isActive).sort((a, b) => b.href.length - a.href.length)[0];

  const doLogout = async () => {
    leaving.current = true;
    await logout();
    toast.info('You have been logged out.');
    router.replace('/');
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-brand-950 text-brand-100">
      <Link href={ROLE_HOME[role]} className="flex items-center gap-2.5 px-6 py-5 text-white">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500"><HeartPulse className="h-5 w-5" /></span>
        <span className="text-lg font-bold tracking-tight">Mediport</span>
      </Link>
      <p className="px-6 pb-2 text-[11px] font-semibold uppercase tracking-widest text-brand-300/70">{ROLE_LABEL[role]} menu</p>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {nav.map((n) => {
          const Icon = n.icon;
          const active = best === n;
          return (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition',
                active ? 'bg-brand-600 text-white shadow-sm' : 'text-brand-100/80 hover:bg-white/10 hover:text-white',
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="flex-1">{n.label}</span>
              {n.badge && count > 0 && (
                <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">{count}</span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <button onClick={doLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-brand-100/80 transition hover:bg-white/10 hover:text-white">
          <LogOut className="h-[18px] w-[18px]" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85%] shadow-2xl">
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-4 z-10 rounded-lg p-1.5 text-white/80 hover:bg-white/10">
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-6">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden">
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex-1" />
        {role === 'doctor' && (
          <Link href="/doctor/notifications" aria-label="Notifications" className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100">
            <Bell className="h-5 w-5" />
            {count > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{count}</span>}
          </Link>
        )}
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold leading-tight text-slate-900">{user.full_name || user.username}</p>
            <p className="text-xs text-slate-500">{ROLE_LABEL[role]}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-800">
            {(user.full_name || user.username).charAt(0).toUpperCase()}
          </div>
          <button onClick={doLogout} className="hidden items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 sm:flex">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
