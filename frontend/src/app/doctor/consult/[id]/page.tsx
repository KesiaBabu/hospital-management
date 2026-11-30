'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Stethoscope } from 'lucide-react';
import { Alert, Button, Card, Field, Input, PageHeader, PageLoader } from '@/components/ui';
import ConsultFields, { EMPTY_CONSULT } from '@/components/ConsultFields';
import { api, errorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { useToast } from '@/lib/toast';
import { useAuth } from '@/lib/auth';
import { useFetch } from '@/lib/useFetch';
import type { Appointment } from '@/lib/types';

export default function ConsultationForm() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { refresh } = useAuth();
  const { data: a, loading, error: loadError } = useFetch<Appointment>(`/appointments/${id}/`);
  const [v, setV] = useState(EMPTY_CONSULT);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/appointments/${id}/consultation/`, { method: 'POST', json: { ...v } });
      toast.success('Consultation submitted successfully.');
      await refresh(); // updates the notification badge
      router.push('/doctor/appointments');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  if (loading) return <PageLoader />;
  if (loadError || !a) return <Alert kind="error">{loadError?.message ?? 'Appointment not found.'}</Alert>;

  return (
    <>
      <PageHeader title="Consultation Form" subtitle={`Token ${a.token_number} · ${formatDateTime(a.appointment_date)}`} icon={<Stethoscope className="h-6 w-6" />} />
      <Card className="max-w-2xl">
        <form onSubmit={submit} className="space-y-5 p-6">
          {error && <Alert kind="error">{error}</Alert>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Patient Name"><Input value={a.patient.patient_name} readOnly className="bg-slate-50" /></Field>
            <Field label="Doctor Name"><Input value={a.doctor.full_name} readOnly className="bg-slate-50" /></Field>
          </div>
          <ConsultFields value={v} onChange={setV} />
          <Button type="submit" loading={busy}>Submit Consultation</Button>
        </form>
      </Card>
    </>
  );
}
