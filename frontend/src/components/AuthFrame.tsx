import Link from 'next/link';
import type { ReactNode } from 'react';
import { HeartPulse } from 'lucide-react';

export default function AuthFrame({ title, subtitle, children, wide }: { title: string; subtitle?: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img src="/images/login.jpeg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-950/90 via-brand-900/50 to-brand-700/30" />
        <div className="relative flex h-full flex-col justify-between p-10 text-white">
          <Link href="/" className="flex items-center gap-2.5 text-xl font-bold"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500"><HeartPulse className="h-5 w-5" /></span>Mediport</Link>
          <div>
            <h2 className="text-3xl font-bold leading-tight">Unified Hospital Management System</h2>
            <p className="mt-2 text-brand-100">Ignite Your Wellness Journey!</p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center bg-slate-50 px-4 py-10 sm:px-8">
        <div className={`w-full ${wide ? 'max-w-lg' : 'max-w-md'}`}>
          <Link href="/" className="mb-8 flex items-center gap-2.5 text-lg font-bold text-slate-900 lg:hidden"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white"><HeartPulse className="h-5 w-5" /></span>Mediport</Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
