'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import AuthFrame from './AuthFrame';
import { Alert, Button, Field, Input, Select } from './ui';
import { api, errorMessage } from '@/lib/api';
import { useFetch } from '@/lib/useFetch';
import type { Department } from '@/lib/types';

const EMPTY = { firstname: '', lastname: '', username: '', email: '', number: '', department: '' };

export default function SignupForm({ kind }: { kind: 'doctor' | 'pharmacy' }) {
  const doctor = kind === 'doctor';
  const { data: departments } = useFetch<Department[]>(doctor ? '/public/departments/' : null);
  const [f, setF] = useState(EMPTY);
  const [image, setImage] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ kind: 'success' | 'warning' | 'error'; text: string } | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const form = new FormData();
      Object.entries(f).forEach(([k, v]) => (doctor || k !== 'department') && form.append(k, v));
      if (doctor && image) form.append('image', image);
      const res = await api<{ detail: string; email_sent: boolean }>(`/register/${kind}/`, { method: 'POST', form });
      setResult({ kind: res.email_sent ? 'success' : 'warning', text: res.detail });
      setF(EMPTY);
      setImage(null);
      (e.target as HTMLFormElement).reset();
    } catch (err) {
      setResult({ kind: 'error', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame title={doctor ? 'Doctor Signup' : 'Pharmacy Signup'} subtitle="A password will be generated and e-mailed to you." wide>
      <form onSubmit={submit} className="space-y-4">
        {result && <Alert kind={result.kind}>{result.text}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First Name" htmlFor="firstname"><Input id="firstname" value={f.firstname} onChange={set('firstname')} required /></Field>
          <Field label="Last Name" htmlFor="lastname"><Input id="lastname" value={f.lastname} onChange={set('lastname')} required /></Field>
        </div>
        <Field label="Username" htmlFor="username"><Input id="username" value={f.username} onChange={set('username')} required autoComplete="username" /></Field>
        <Field label="Email" htmlFor="email"><Input id="email" type="email" value={f.email} onChange={set('email')} required /></Field>
        <Field label="Contact Number" htmlFor="number" hint="10 digits">
          <Input id="number" type="tel" value={f.number} onChange={set('number')} pattern="[0-9]{10}" title="Enter a 10 digit number" required />
        </Field>
        {doctor && (
          <>
            <Field label="Department" htmlFor="department">
              <Select id="department" value={f.department} onChange={set('department')} required>
                <option value="" disabled>Select a department</option>
                {departments?.map((d) => <option key={d.id} value={d.id}>{d.department_name}</option>)}
              </Select>
            </Field>
            <Field label="Profile Picture" htmlFor="image">
              <input id="image" type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-brand-700 hover:file:bg-brand-100" />
            </Field>
          </>
        )}
        <Button type="submit" loading={busy} className="w-full" size="lg">Signup</Button>
        <p className="text-center text-sm text-slate-500">Already have an account? <Link href="/login" className="font-medium text-brand-700 hover:underline">Login</Link></p>
      </form>
    </AuthFrame>
  );
}
