'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { UserPlus } from 'lucide-react';
import { Alert, Button, Card, Field, Input, PageHeader, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useToast } from '@/lib/toast';
import type { Patient } from '@/lib/types';

export default function RegisterPatient() {
  const router = useRouter();
  const toast = useToast();
  const [f, setF] = useState({ pname: '', paddress: '', pnumber: '', email: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api<{ patient: Patient; email_sent: boolean }>('/patients/', { method: 'POST', json: f });
      toast.success(`Patient registered. Patient ID: ${res.patient.patient_id}`);
      if (!res.email_sent) toast.warning('The confirmation e-mail could not be sent (check the server e-mail settings).');
      router.push(`/reception/appointments/new/${res.patient.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Register Patient" subtitle="Enter the patient's details. A unique Patient ID is generated and e-mailed." icon={<UserPlus className="h-6 w-6" />} />
      <Card className="max-w-2xl">
        <form onSubmit={submit} className="space-y-5 p-6">
          {error && <Alert kind="error">{error}</Alert>}
          <Field label="Patient Name" htmlFor="pname"><Input id="pname" value={f.pname} onChange={set('pname')} required /></Field>
          <Field label="Address" htmlFor="paddress"><Textarea id="paddress" rows={3} value={f.paddress} onChange={set('paddress')} required /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Mobile Number" htmlFor="pnumber" hint="10 digits"><Input id="pnumber" type="tel" value={f.pnumber} onChange={set('pnumber')} pattern="[0-9]{10}" title="Enter a 10 digit number" required /></Field>
            <Field label="Email" htmlFor="email"><Input id="email" type="email" value={f.email} onChange={set('email')} required /></Field>
          </div>
          <Button type="submit" loading={busy}>Register &amp; Continue</Button>
        </form>
      </Card>
    </>
  );
}
