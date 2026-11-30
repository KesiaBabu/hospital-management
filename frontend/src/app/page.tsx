'use client';

import Link from 'next/link';
import type { FormEvent } from 'react';
import { Clock, Pill, Stethoscope, ArrowRight, ShieldCheck, CalendarCheck, Receipt } from 'lucide-react';
import PublicNav from '@/components/PublicNav';
import { Button, Field, Input, Textarea } from '@/components/ui';
import { useToast } from '@/lib/toast';

const SERVICES = [
  { icon: Clock, title: '24/7 Availability', text: 'Round-the-clock medical assistance and emergency support.' },
  { icon: Stethoscope, title: 'Expert Doctors', text: 'Skilled, certified, and compassionate professionals at your service.' },
  { icon: Pill, title: 'In-House Pharmacy', text: 'Fast and easy access to your prescribed medications.' },
];

export default function Home() {
  const toast = useToast();
  
  // The contact form on the original page is static (it has no backend action); same here.
  const onContact = (e: FormEvent) => {
    e.preventDefault();
    toast.success('Thanks! Your message has been noted.');
    (e.target as HTMLFormElement).reset();
  };

  return (
    <div>
      <PublicNav />

      <section id="home" className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-brand-600 text-white">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/5" />
        <div className="absolute -bottom-32 left-1/3 h-96 w-96 rounded-full bg-white/5" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide ring-1 ring-white/20">
              <ShieldCheck className="h-3.5 w-3.5" /> Unified Hospital Management
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Mediport – Unified Hospital Management System</h1>
            <p className="mt-4 text-lg text-brand-100">Ignite Your Wellness Journey!</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-brand-800 shadow hover:bg-brand-50">Login <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/signup/doctor" className="rounded-lg bg-amber-400 px-5 py-3 text-sm font-semibold text-amber-950 shadow hover:bg-amber-300">Signup as Doctor</Link>
              <Link href="/signup/pharmacy" className="rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow hover:bg-emerald-400">Signup as Pharmacy</Link>
            </div>
          </div>
          <div className="hidden justify-center md:flex">
            <div className="rounded-[2rem] bg-white p-6 shadow-2xl ring-8 ring-white/10">
              <img src="/images/dg.png" alt="Doctors" className="h-80 w-80 object-contain" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:grid-cols-3 sm:px-6">
          {[{ i: CalendarCheck, t: 'Quick appointments' }, { i: Receipt, t: 'Efficient billing' }, { i: Pill, t: 'Real-time prescription tracking' }].map(({ i: I, t }) => (
            <div key={t} className="flex items-center gap-3 text-sm font-semibold text-slate-700">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><I className="h-5 w-5" /></span>{t}
            </div>
          ))}
        </div>
      </section>

      <section id="services" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">Our Services</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {SERVICES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-card transition hover:-translate-y-1 hover:shadow-lg">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700"><Icon className="h-7 w-7" /></div>
              <h3 className="mt-5 text-lg font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="about" className="bg-white py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 md:grid-cols-2">
          <img src="/images/doctor.jpg" alt="Stethoscope on clipboard" className="rounded-2xl object-cover shadow-card" />
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">About Us</h2>
            <p className="mt-4 leading-relaxed text-slate-600">
              We are a tech-driven healthcare system delivering advanced care with compassion. Our mission is to offer personalized and transparent medical services for everyone.
              At Mediport, we blend technology and empathy to simplify hospital operations, enabling seamless communication between doctors, pharmacies, and patients.
              Our platform ensures accurate records, quick appointments, efficient billing, and real-time prescription tracking — all in one place.
            </p>
          </div>
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">Contact Us</h2>
        <div className="mx-auto mt-10 grid max-w-4xl gap-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card md:grid-cols-2">
          <form onSubmit={onContact} className="space-y-4 p-6 sm:p-8">
            <Field label="Name" htmlFor="c-name"><Input id="c-name" placeholder="Enter your name" /></Field>
            <Field label="Email" htmlFor="c-email"><Input id="c-email" type="email" placeholder="Enter your email" /></Field>
            <Field label="Message" htmlFor="c-msg"><Textarea id="c-msg" rows={3} placeholder="Your message..." /></Field>
            <Button type="submit" className="w-full">Submit</Button>
          </form>
          <img src="/images/login.jpeg" alt="Contact Us" className="hidden h-full w-full object-cover md:block" />
        </div>
      </section>

      <footer className="bg-brand-950 text-brand-100">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm sm:flex-row sm:px-6">
          <p>Mediport &copy; 2025 — All rights reserved</p>
          <div className="flex gap-5">
            {['home', 'services', 'about', 'contact'].map((s) => (
              <a key={s} href={`#${s}`} className="capitalize hover:text-white">{s}</a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
