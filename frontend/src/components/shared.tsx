'use client';

import Link from 'next/link';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Download, FileText, KeyRound, User as UserIcon } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { useToast } from '@/lib/toast';
import type { Consultation, Patient } from '@/lib/types';
import {
  Alert, Button, ButtonLink, Card, CardHeader, EmptyState, Field, Input, InfoItem, Table, TBody, TD, TH, THead, TR,
} from './ui';

export function PatientCard({ patient }: { patient: Patient }) {
  return (
    <Card>
      <CardHeader title="Basic Information" icon={<UserIcon className="h-5 w-5" />} />
      <dl className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
        <InfoItem label="Patient ID" value={<span className="font-mono tracking-wider">{patient.patient_id}</span>} />
        <InfoItem label="Name" value={patient.patient_name} />
        <InfoItem label="Mobile Number" value={patient.mobile_number} />
        <InfoItem label="Email" value={patient.email} />
        <div className="sm:col-span-2"><InfoItem label="Address" value={patient.patient_address} /></div>
      </dl>
    </Card>
  );
}

export function ConsultationHistory({ items, download }: { items: Consultation[]; download?: boolean }) {
  return (
    <Card>
      <CardHeader title="Consultation History" icon={<FileText className="h-5 w-5" />} />
      {items.length === 0 ? (
        <EmptyState title="No consultation history available." />
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Date &amp; Time</TH><TH>Department</TH><TH>Doctor</TH><TH>Illness</TH><TH>Medicine</TH><TH>Consumption Time</TH>
              {download && <TH>Download</TH>}
            </tr>
          </THead>
          <TBody>
            {items.map((c) => (
              <TR key={c.id}>
                <TD className="whitespace-nowrap">{formatDateTime(c.timestamp)}</TD>
                <TD>{c.appointment.department.department_name}</TD>
                <TD>{c.appointment.doctor.full_name}</TD>
                <TD>{c.illness}</TD>
                <TD>{c.medicine_name}</TD>
                <TD className="capitalize">{c.consumption_time}</TD>
                {download && (
                  <TD>
                    <ButtonLink href={`/api/consultations/${c.id}/download/`} size="sm" variant="secondary" download>
                      <Download className="h-3.5 w-3.5" /> PDF
                    </ButtonLink>
                  </TD>
                )}
              </TR>
            ))}
          </TBody>
        </Table>
      )}
    </Card>
  );
}

/** Search by Patient ID -> navigates to `${basePath}/${patientId}` */
export function PatientIdSearch({ basePath, router, hint }: { basePath: string; router: { push: (p: string) => void }; hint?: ReactNode }) {
  const [id, setId] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (id.trim()) router.push(`${basePath}/${encodeURIComponent(id.trim())}`);
  };
  return (
    <Card className="mx-auto max-w-xl">
      <form onSubmit={submit} className="space-y-5 p-6">
        <Field label="Enter Patient ID" htmlFor="patient_id" hint="The 8-character ID e-mailed to the patient at registration.">
          <Input id="patient_id" value={id} onChange={(e) => setId(e.target.value)} placeholder="e.g. A1B2C3D4" required autoFocus className="font-mono tracking-wider" />
        </Field>
        {hint}
        <Button type="submit" className="w-full">Search</Button>
      </form>
    </Card>
  );
}

/** Used by both doctor (change_password) and pharmacy (p_change_password) - same rules. */
export function ChangePasswordForm() {
  const toast = useToast();
  const [f, setF] = useState({ old_password: '', new_password1: '', new_password2: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/auth/change-password/', { method: 'POST', json: f });
      toast.success('Your password was successfully updated!');
      setF({ old_password: '', new_password1: '', new_password2: '' });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mx-auto max-w-xl">
      <form onSubmit={submit} className="space-y-5 p-6">
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Old Password" htmlFor="old_password"><Input id="old_password" type="password" value={f.old_password} onChange={set('old_password')} required autoComplete="current-password" /></Field>
        <Field label="New Password" htmlFor="new_password1" hint="At least 8 characters with an uppercase letter, a lowercase letter, a digit and a special character.">
          <Input id="new_password1" type="password" value={f.new_password1} onChange={set('new_password1')} required autoComplete="new-password" />
        </Field>
        <Field label="Confirm New Password" htmlFor="new_password2"><Input id="new_password2" type="password" value={f.new_password2} onChange={set('new_password2')} required autoComplete="new-password" /></Field>
        <Button type="submit" loading={busy} className="w-full"><KeyRound className="h-4 w-4" /> Change Password</Button>
      </form>
    </Card>
  );
}

/** Dashboard tile grid (reception / doctor / pharmacy home) */
export function Tiles({ items }: { items: { href: string; label: string; hint: string; icon: ReactNode; badge?: number }[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((t) => (
        <Link key={t.href} href={t.href} className="group relative rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lg">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">{t.icon}</div>
          <p className="font-semibold text-slate-900">{t.label}</p>
          <p className="mt-1 text-sm text-slate-500">{t.hint}</p>
          {!!t.badge && <span className="absolute right-4 top-4 rounded-full bg-red-500 px-2.5 py-0.5 text-xs font-bold text-white">{t.badge}</span>}
        </Link>
      ))}
    </div>
  );
}
